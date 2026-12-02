#!/usr/bin/env python3
"""Passive compliance-signal collector for a public website.

Part of the site-compliance-audit skill. Standard library only.

What it does (and does not do):
  * GET requests only, same origin only, honours robots.txt (and Crawl-delay),
    waits --delay seconds between requests, identifies itself honestly.
  * Never submits forms, never logs in, never follows add-to-cart / logout links.
  * Reads raw HTML only. Trackers or banners injected by JavaScript are invisible
    to it. Everything it reports is a LEAD to confirm in a real browser, not proof.

Usage:
  python collect_signals.py <url> [--max-pages N] [--delay SECONDS] [--out FILE.json]
"""

import argparse
import gzip
import json
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import zlib
from datetime import datetime, timezone
from html.parser import HTMLParser

# Hebrew/other non-ASCII must print correctly on Windows consoles (cp1252/cp1255 default).
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

VERSION = "1.0"
UA_TOKEN = "SiteComplianceAudit"
USER_AGENT = f"Mozilla/5.0 (compatible; {UA_TOKEN}/{VERSION}; passive compliance signal collector)"
TIMEOUT = 20
MAX_BYTES = 3_000_000

# --------------------------------------------------------------------------------------
# Knowledge tables
# --------------------------------------------------------------------------------------

# name -> (category, [lowercase substrings or regexes searched in raw HTML])
THIRD_PARTY = {
    # analytics / ads / pixels
    "Google Analytics 4": ("analytics", [r"gtag/js\?id=g-", r"gtag\(\s*['\"]config['\"]\s*,\s*['\"]g-", "google-analytics.com/g/collect"]),
    "Google Universal Analytics": ("analytics", ["google-analytics.com/analytics.js", r"['\"]ua-\d{4,}-\d+['\"]"]),
    "Google Tag Manager": ("tag-manager", ["googletagmanager.com/gtm.js", r"gtm-[a-z0-9]{5,8}\b"]),
    "Google Ads / DoubleClick": ("ads", ["googleadservices.com", "googleads.g.doubleclick.net", "doubleclick.net", r"['\"]aw-\d{6,}['\"]"]),
    "Meta Pixel": ("ads", ["connect.facebook.net", r"fbq\(\s*['\"]init", "facebook.com/tr?"]),
    "TikTok Pixel": ("ads", ["analytics.tiktok.com", r"ttq\.load\("]),
    "LinkedIn Insight": ("ads", ["snap.licdn.com", "_linkedin_partner_id", "px.ads.linkedin.com"]),
    "X/Twitter Pixel": ("ads", ["static.ads-twitter.com", "analytics.twitter.com"]),
    "Pinterest Tag": ("ads", ["s.pinimg.com/ct/", r"pintrk\("]),
    "Snap Pixel": ("ads", ["sc-static.net/scevent", "tr.snapchat.com"]),
    "Microsoft/Bing UET": ("ads", ["bat.bing.com"]),
    "Criteo": ("ads", ["static.criteo.net", "criteo.com/js"]),
    "Taboola": ("ads", ["cdn.taboola.com"]),
    "Outbrain": ("ads", ["outbrain.com/outbrain.js", "widgets.outbrain.com"]),
    "Yandex Metrica": ("analytics", ["mc.yandex.ru"]),
    # session replay
    "Hotjar": ("session-replay", ["static.hotjar.com", "hotjar.com/c/hotjar", r"_hjsettings"]),
    "Microsoft Clarity": ("session-replay", ["clarity.ms/tag", "www.clarity.ms"]),
    "FullStory": ("session-replay", ["fullstory.com/s/fs.js", "edge.fullstory.com"]),
    "Mouseflow": ("session-replay", ["cdn.mouseflow.com"]),
    "LogRocket": ("session-replay", ["cdn.logrocket.io", "cdn.lr-ingest"]),
    "Smartlook": ("session-replay", ["web-sdk.smartlook.com", "rec.smartlook.com"]),
    "Lucky Orange": ("session-replay", ["luckyorange.com", "luckyorange.net"]),
    "Heap": ("session-replay", ["cdn.heapanalytics.com"]),
    "Crazy Egg": ("session-replay", ["script.crazyegg.com"]),
    # embeds and third-party resources with legal weight
    "Google Fonts (remote)": ("remote-font", ["fonts.googleapis.com", "fonts.gstatic.com"]),
    "Google reCAPTCHA": ("captcha", ["google.com/recaptcha", "gstatic.com/recaptcha", "recaptcha/api.js"]),
    "hCaptcha": ("captcha", ["hcaptcha.com/1/api.js", "js.hcaptcha.com"]),
    "YouTube embed": ("video-embed", ["youtube.com/embed/", "youtube-nocookie.com/embed/"]),
    "Vimeo embed": ("video-embed", ["player.vimeo.com"]),
    "Google Maps embed": ("map-embed", ["maps.googleapis.com", "google.com/maps/embed"]),
    # chat
    "Intercom": ("chat", ["widget.intercom.io", "js.intercomcdn.com"]),
    "Drift": ("chat", ["js.driftt.com"]),
    "Zendesk Chat": ("chat", ["static.zdassets.com"]),
    "Tidio": ("chat", ["code.tidio.co"]),
    "tawk.to": ("chat", ["embed.tawk.to"]),
    "LiveChat": ("chat", ["cdn.livechatinc.com"]),
    "Crisp": ("chat", ["client.crisp.chat"]),
    "HubSpot": ("chat/crm", ["js.hs-scripts.com", "js.hsforms.net", "js.hs-analytics.net"]),
    # consent management platforms
    "OneTrust (CMP)": ("cmp", ["cdn.cookielaw.org", "otsdkstub.js", "optanon"]),
    "Cookiebot (CMP)": ("cmp", ["consent.cookiebot.com", "consentcdn.cookiebot.com"]),
    "Didomi (CMP)": ("cmp", ["sdk.privacy-center.org", "didomiconfig"]),
    "Usercentrics (CMP)": ("cmp", ["app.usercentrics.eu", "web.cmp.usercentrics.eu"]),
    "Iubenda (CMP)": ("cmp", ["cdn.iubenda.com", "_iub.csconfiguration"]),
    "CookieYes (CMP)": ("cmp", ["cdn-cookieyes.com", "cookieyes"]),
    "Complianz (CMP)": ("cmp", ["complianz", "cmplz_"]),
    "Termly (CMP)": ("cmp", ["app.termly.io"]),
    "Osano (CMP)": ("cmp", ["cmp.osano.com"]),
    "TrustArc (CMP)": ("cmp", ["consent.trustarc.com"]),
    "Quantcast Choice (CMP)": ("cmp", ["quantcast.mgr.consensu.org", "cmp.quantcast.com"]),
    "Borlabs Cookie (CMP)": ("cmp", ["borlabs-cookie"]),
    "CookieHub (CMP)": ("cmp", ["cookiehub.net"]),
    "Axeptio (CMP)": ("cmp", ["axept.io"]),
    "Shopify consent API": ("cmp", ["customerprivacy"]),
    # accessibility overlays
    "accessiBe (overlay)": ("a11y-overlay", ["acsbapp.com", "acsbap.com", "acsb.js"]),
    "UserWay (overlay)": ("a11y-overlay", ["cdn.userway.org"]),
    "EqualWeb / Nagich (overlay)": ("a11y-overlay", ["cdn.equalweb.com", "nagich.co.il", "nagich.com"]),
    "Enable (overlay)": ("a11y-overlay", ["enable.co.il"]),
    "AudioEye (overlay)": ("a11y-overlay", ["audioeye.com"]),
    "Recite Me (overlay)": ("a11y-overlay", ["reciteme.com"]),
    "Nagishli (overlay)": ("a11y-overlay", ["nagishli"]),
    "Negish (overlay)": ("a11y-overlay", ["negish.com", "negish."]),
    "One Click Accessibility (overlay)": ("a11y-overlay", ["pojo-a11y", "one-click-accessibility"]),
    "Max Access (overlay)": ("a11y-overlay", ["maxaccess"]),
    # payments / platforms (context)
    "Stripe.js": ("payment", ["js.stripe.com"]),
    "PayPal SDK": ("payment", ["paypal.com/sdk/js", "paypalobjects.com"]),
    "Shopify": ("platform", ["cdn.shopify.com", "myshopify.com"]),
    "WooCommerce": ("platform", ["woocommerce"]),
    "WordPress": ("platform", ["wp-content/", "wp-includes/"]),
    "Wix": ("platform", ["static.wixstatic.com", "wix.com"]),
    "Elementor": ("platform", ["elementor"]),
}

TRACKER_COOKIE_PREFIXES = {
    "_ga": "Google Analytics", "_gid": "Google Analytics", "_gcl_": "Google Ads", "IDE": "DoubleClick",
    "_fbp": "Meta", "_fbc": "Meta", "fr": "Meta", "_ttp": "TikTok", "_hj": "Hotjar", "_clck": "Clarity",
    "_clsk": "Clarity", "li_": "LinkedIn", "bcookie": "LinkedIn", "_pin": "Pinterest", "_uet": "Bing",
    "_scid": "Snap", "_ym": "Yandex",
}

# category -> keywords matched (lowercase) in link text OR href
LEGAL_PAGES = {
    "privacy": ["privacy", "privacidad", "privacidade", "confidentialit", "datenschutz", "privacybeleid",
                "prywatno", "gizlilik", "kvkk", "aydınlatma", "aydinlatma", "конфиденциальн", "פרטיות",
                "الخصوصية", "プライバシー", "개인정보", "隐私", "informativa"],
    "terms": ["terms", "conditions", "tos", "agb", "cgv", "cgu", "términos", "terminos", "condiciones",
              "termos", "condizioni", "voorwaarden", "regulamin", "sözleşme", "sozlesme", "соглашение",
              "оферта", "תקנון", "תנאי שימוש", "תנאי השימוש", "الشروط", "利用規約", "이용약관", "用户协议",
              "服务条款", "syarat"],
    "cookies": ["cookie", "cookies", "çerez", "cerez", "עוגיות", "קוקיז"],
    "accessibility": ["accessibility", "accessibilit", "barrierefrei", "accesibilidad", "acessibilidade",
                      "toegankelijkheid", "נגישות", "a11y"],
    "imprint": ["impressum", "imprint", "mentions légales", "mentions legales", "mentions-legales",
                "aviso legal", "aviso-legal", "note legali", "colofon", "künye", "kunye", "реквизиты",
                "legal notice", "company information", "特定商取引", "tokushoho", "사업자 정보", "备案"],
    "cancellation": ["ביטול עסקה", "ביטול הזמנה", "ביטול מנוי", "ביטול", "cancel", "withdraw", "widerruf",
                     "rétractation", "retractation", "desistimiento", "arrependimento", "recesso",
                     "herroeping", "odstąpienie", "cayma", "kündigen", "kuendigen", "kündigung", "청약철회"],
    "returns": ["return", "refund", "החזר", "החזרות", "החלפות", "retour", "devolu", "rückgabe", "reso",
                "iade", "возврат", "返品", "退换货", "pengembalian"],
    "shipping": ["shipping", "delivery", "משלוח", "משלוחים", "versand", "livraison", "envío", "envio",
                 "spedizion", "verzending", "teslimat", "доставка", "配送"],
    "do_not_sell": ["do not sell", "do-not-sell", "donotsell", "your privacy choices", "privacy choices",
                    "opt-out", "opt out of sale", "limit the use"],
    "contact": ["contact", "kontakt", "contacto", "contato", "contatti", "iletişim", "iletisim",
                "контакт", "צור קשר", "יצירת קשר", "اتصل", "お問い合わせ", "문의", "联系"],
    "consumer_health": ["consumer health data"],
    "dmca": ["dmca", "copyright", "זכויות יוצרים"],
    "about": ["about", "über uns", "ueber-uns", "à propos", "quienes somos", "quem somos", "chi siamo",
              "אודות", "עלינו", "من نحن", "会社概要", "运营会社"],
}

CURRENCY_SYMBOLS = {"₪": "ILS", "€": "EUR", "£": "GBP", "¥": "JPY/CNY", "₹": "INR", "₩": "KRW",
                    "R$": "BRL", "₺": "TRY", "₽": "RUB", "₫": "VND", "฿": "THB", "zł": "PLN",
                    "CHF": "CHF", "A$": "AUD", "C$": "CAD", "US$": "USD", "$": "USD/other-dollar"}
CURRENCY_CODES = ["ILS", "NIS", "EUR", "USD", "GBP", "CHF", "JPY", "CNY", "CAD", "AUD", "NZD", "BRL",
                  "INR", "KRW", "MXN", "ARS", "CLP", "COP", "TRY", "RUB", "AED", "SAR", "ZAR", "SGD",
                  "HKD", "TWD", "THB", "VND", "IDR", "MYR", "PHP", "PLN", "SEK", "NOK", "DKK", "CZK", "HUF"]
HEBREW_CURRENCY_WORDS = ["ש\"ח", "ש״ח", "שקל", "שקלים"]

PHONE_CODES = {
    "972": "IL", "44": "UK", "49": "DE", "33": "FR", "39": "IT", "34": "ES", "31": "NL", "41": "CH",
    "43": "AT", "32": "BE", "351": "PT", "353": "IE", "48": "PL", "46": "SE", "47": "NO", "45": "DK",
    "358": "FI", "30": "GR", "420": "CZ", "36": "HU", "40": "RO", "61": "AU", "64": "NZ", "55": "BR",
    "52": "MX", "54": "AR", "56": "CL", "57": "CO", "81": "JP", "82": "KR", "86": "CN", "852": "HK",
    "886": "TW", "65": "SG", "66": "TH", "84": "VN", "62": "ID", "60": "MY", "63": "PH", "91": "IN",
    "7": "RU/KZ", "90": "TR", "971": "AE", "966": "SA", "27": "ZA", "234": "NG", "254": "KE", "20": "EG",
    "1": "US/CA",
}

TLD_COUNTRY = {"il": "IL", "de": "DE", "at": "AT", "ch": "CH", "fr": "FR", "it": "IT", "es": "ES",
               "nl": "NL", "be": "BE", "pt": "PT", "ie": "IE", "pl": "PL", "se": "SE", "no": "NO",
               "dk": "DK", "fi": "FI", "uk": "UK", "eu": "EU", "us": "US", "ca": "CA", "au": "AU",
               "nz": "NZ", "br": "BR", "mx": "MX", "ar": "AR", "cl": "CL", "co": "CO", "jp": "JP",
               "kr": "KR", "cn": "CN", "hk": "HK", "tw": "TW", "sg": "SG", "th": "TH", "vn": "VN",
               "id": "ID", "my": "MY", "ph": "PH", "in": "IN", "ru": "RU", "tr": "TR", "ae": "AE",
               "sa": "SA", "za": "ZA", "ng": "NG", "ke": "KE", "eg": "EG", "gr": "GR", "cz": "CZ",
               "hu": "HU", "ro": "RO"}

# (label, regex, flags). Matches are CANDIDATES only.
ID_PATTERNS = [
    ("IL company/dealer no. (ח.פ./ע.מ.)", r"(?:ח\.?\s?פ\.?|ח\"פ|ח״פ|ע\.?\s?מ\.?|ע\"מ|ע״מ|עוסק\s+מורשה|מס['׳]?\s*עוסק|ח\.צ\.?)\s*[:\-]?\s*(\d{9})", 0),
    ("EU VAT", r"\b(ATU\d{8}|BE[01]\d{9}|BG\d{9,10}|CY\d{8}[A-Z]|CZ\d{8,10}|DE\d{9}|DK\d{8}|EE\d{9}|EL\d{9}|ES[A-Z0-9]\d{7}[A-Z0-9]|FI\d{8}|FR[0-9A-Z]{2}\d{9}|HR\d{11}|HU\d{8}|IE\d{7}[A-Z]{1,2}|IT\d{11}|LT\d{9,12}|LU\d{8}|LV\d{11}|MT\d{8}|NL\d{9}B\d{2}|PL\d{10}|PT\d{9}|RO\d{2,10}|SE\d{12}|SI\d{8}|SK\d{10}|XI\d{9,12})\b", 0),
    ("UK VAT", r"\bGB\s?(\d{3}\s?\d{4}\s?\d{2}(?:\s?\d{3})?)\b", 0),
    ("UK company no.", r"(?:company\s+(?:registration\s+)?(?:no\.?|number)|registered\s+(?:in\s+england[^.]{0,40}?)?(?:no\.?|number))\s*[:\-]?\s*([A-Z]{2}\d{6}|\d{8})\b", re.I),
    ("DE register (HRB/HRA)", r"\b(HR[AB]\s?\d{2,6})\b", 0),
    ("US EIN", r"(?:EIN|employer\s+identification|tax\s+id)[^0-9]{0,12}(\d{2}-\d{7})\b", re.I),
    ("CH UID", r"\b(CHE-?\d{3}\.\d{3}\.\d{3})\b", 0),
    ("AU ABN", r"\bABN[:\s]*(\d{2}\s?\d{3}\s?\d{3}\s?\d{3})\b", 0),
    ("BR CNPJ", r"\b(\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2})\b", 0),
    ("FR SIREN/SIRET/RCS", r"(?:SIRE[NT]|RCS)[^0-9]{0,20}(\d{3}\s?\d{3}\s?\d{3}(?:\s?\d{5})?)", 0),
    ("IN GSTIN", r"\b(\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9])\b", 0),
    ("CN ICP filing", r"([一-鿿]ICP[备証证]\s?\d+号?(?:-\d+)?)", 0),
    ("JP invoice/corporate no.", r"\b(T\d{13})\b", 0),
    ("KR mail-order report no.", r"(통신판매업\s*신고[^0-9]{0,10}[\d\-가-힣]{6,30})", 0),
    ("TR MERSIS", r"MERSIS[^0-9]{0,15}(\d{16})", re.I),
    ("ZA company reg.", r"\b(\d{4}/\d{6}/\d{2})\b", 0),
]

SWITCHER_WORDS = ["english", "עברית", "deutsch", "français", "francais", "español", "espanol", "italiano",
                  "português", "portugues", "русский", "العربية", "日本語", "한국어", "中文", "nederlands",
                  "polski", "türkçe", "turkce", "choose country", "select country", "country/region",
                  "change country", "ship to", "בחירת שפה", "language"]

GEO_PHRASES = [
    r"not available in your (?:country|region)", r"we (?:do not|don't) ship to[^.<]{0,80}",
    r"we ship (?:to|worldwide)[^.<]{0,80}", r"ships? worldwide", r"international shipping[^.<]{0,60}",
    r"free shipping (?:to|in)[^.<]{0,60}", r"shipping to[^.<]{0,60}",
    r"משלוח(?:ים)? (?:לכל הארץ|לחו\"ל|לחו״ל|בינלאומי)[^.<]{0,40}", r"(?:לא|אין) (?:משלוח|שולחים)[^.<]{0,60}",
    r"wir liefern[^.<]{0,60}", r"livraison (?:en|vers|dans)[^.<]{0,60}",
]

SECURITY_HEADERS = ["strict-transport-security", "content-security-policy", "x-content-type-options",
                    "referrer-policy", "permissions-policy", "x-frame-options"]

ACCEPT_LANG_PROBES = ["en-US,en;q=0.9", "he-IL,he;q=0.9", "de-DE,de;q=0.9", "fr-FR,fr;q=0.9"]

SKIP_URL_PARTS = ["add-to-cart", "add_to_cart", "logout", "log-out", "signout", "sign-out", "delete",
                  "remove", "unsubscribe", "action=", "wp-login", "/wp-admin", "mailto:", "tel:",
                  "javascript:", "whatsapp:", "/cart/add", "/checkout/", "/my-account"]
SKIP_EXT = (".pdf", ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".zip", ".mp4", ".mp3", ".doc",
            ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".xml", ".json", ".css", ".js", ".ico", ".avif")
LEGAL_PRIORITY = ["privacy", "terms", "accessibility", "imprint", "cookies", "cancellation", "returns",
                  "do_not_sell", "shipping", "contact", "consumer_health", "dmca", "about"]

MARKETING_WORDS = ["newsletter", "marketing", "offers", "promotion", "updates", "partners", "sms",
                   "דיוור", "עדכונים", "מבצעים", "פרסומ", "ניוזלטר", "הטבות", "werbung", "angebote"]


# --------------------------------------------------------------------------------------
# HTTP
# --------------------------------------------------------------------------------------

class RecordingRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Records every hop (status, location, Set-Cookie) while following redirects."""

    def __init__(self):
        super().__init__()
        self.hops = []

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        self.hops.append({
            "url": req.full_url,
            "status": code,
            "location": newurl,
            "set_cookie": headers.get_all("Set-Cookie") or [],
        })
        new = super().redirect_request(req, fp, code, msg, headers, newurl)
        if new is not None:
            # keep our probe headers (e.g. Sec-GPC, Accept-Language) across redirects
            for k, v in req.header_items():
                if k.lower() not in ("host", "content-length", "content-type"):
                    new.add_unredirected_header(k, v)
        return new


class Fetcher:
    def __init__(self, delay):
        self.delay = delay
        self.last = 0.0
        self.count = 0
        self.ctx = ssl.create_default_context()

    def wait(self):
        gap = time.monotonic() - self.last
        if self.last and gap < self.delay:
            time.sleep(self.delay - gap)
        self.last = time.monotonic()

    def get(self, url, headers=None, read_body=True, max_bytes=MAX_BYTES):
        self.wait()
        self.count += 1
        handler = RecordingRedirectHandler()
        opener = urllib.request.build_opener(handler, urllib.request.HTTPSHandler(context=self.ctx))
        h = {"User-Agent": USER_AGENT,
             "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
             "Accept-Encoding": "gzip, deflate"}
        if headers:
            h.update(headers)
        req = urllib.request.Request(url, headers=h, method="GET")
        out = {"requested_url": url, "final_url": url, "status": None, "headers": {}, "set_cookie": [],
               "redirects": [], "body": "", "error": None}
        try:
            resp = opener.open(req, timeout=TIMEOUT)
        except urllib.error.HTTPError as e:
            resp = e
        except (urllib.error.URLError, socket.timeout, ssl.SSLError, ConnectionError, OSError) as e:
            out["error"] = f"{type(e).__name__}: {getattr(e, 'reason', e)}"
            out["redirects"] = handler.hops
            return out
        try:
            out["status"] = resp.status if hasattr(resp, "status") else resp.code
            out["final_url"] = resp.geturl() or url
            out["headers"] = {k.lower(): v for k, v in resp.headers.items()}
            out["set_cookie"] = resp.headers.get_all("Set-Cookie") or []
            out["redirects"] = handler.hops
            if read_body:
                raw = resp.read(max_bytes + 1)
                if len(raw) > max_bytes:
                    raw = raw[:max_bytes]
                    out["truncated"] = True
                enc = (resp.headers.get("Content-Encoding") or "").lower()
                try:
                    if "gzip" in enc:
                        raw = gzip.decompress(raw)
                    elif "deflate" in enc:
                        raw = zlib.decompress(raw, -zlib.MAX_WBITS)
                except (OSError, zlib.error, EOFError):
                    pass
                out["body"] = decode_body(raw, resp.headers.get("Content-Type", ""))
        except (socket.timeout, OSError) as e:
            out["error"] = f"read error: {e}"
        finally:
            try:
                resp.close()
            except Exception:
                pass
        return out


def decode_body(raw, content_type):
    charset = None
    m = re.search(r"charset=([\w\-]+)", content_type or "", re.I)
    if m:
        charset = m.group(1)
    if not charset:
        m = re.search(rb"<meta[^>]+charset=[\"']?([\w\-]+)", raw[:4096], re.I)
        if m:
            charset = m.group(1).decode("ascii", "ignore")
    for cs in (charset, "utf-8", "windows-1255", "latin-1"):
        if not cs:
            continue
        try:
            return raw.decode(cs)
        except (LookupError, UnicodeDecodeError):
            continue
    return raw.decode("utf-8", "replace")


# --------------------------------------------------------------------------------------
# HTML parsing
# --------------------------------------------------------------------------------------

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.html_lang = None
        self.html_dir = None
        self.title = ""
        self.hreflang = []
        self.og_locale = []
        self.meta = {}
        self.links = []          # {"href","text","hreflang"}
        self.scripts_src = []
        self.iframes = []
        self.stylesheets = []
        self.jsonld = []
        self.text_parts = []
        self.forms = []
        self.selects = []
        self._in = {"script": False, "style": False, "title": False, "a": False, "label": False,
                    "noscript": False, "option": False}
        self._script_type = None
        self._script_buf = []
        self._a = None
        self._form = None
        self._label = None
        self._select = None

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag == "html":
            self.html_lang = a.get("lang") or a.get("xml:lang")
            self.html_dir = a.get("dir")
        elif tag == "title":
            self._in["title"] = True
        elif tag == "meta":
            key = (a.get("property") or a.get("name") or a.get("itemprop") or "").lower()
            if key:
                self.meta.setdefault(key, []).append(a.get("content", ""))
                if key == "og:locale" or key == "og:locale:alternate":
                    self.og_locale.append(a.get("content", ""))
        elif tag == "link":
            rel = a.get("rel", "").lower()
            if "alternate" in rel and a.get("hreflang"):
                self.hreflang.append({"hreflang": a.get("hreflang"), "href": a.get("href")})
            if "stylesheet" in rel or a.get("as") == "font" or "preconnect" in rel:
                self.stylesheets.append(a.get("href", ""))
        elif tag == "script":
            self._in["script"] = True
            self._script_type = a.get("type", "").lower()
            self._script_buf = []
            if a.get("src"):
                self.scripts_src.append(a.get("src"))
        elif tag == "style":
            self._in["style"] = True
        elif tag == "noscript":
            self._in["noscript"] = True
        elif tag == "iframe":
            self.iframes.append(a.get("src") or a.get("data-src") or "")
        elif tag == "a":
            self._a = {"href": a.get("href", ""), "text": "", "hreflang": a.get("hreflang", ""),
                       "aria": a.get("aria-label", "") or a.get("title", "")}
        elif tag == "form":
            self._form = {"action": a.get("action", ""), "method": (a.get("method") or "").lower() or None,
                          "id": a.get("id", ""), "fields": [], "prechecked": [], "links": [], "text": ""}
        elif tag in ("input", "textarea", "select") and self._form is not None:
            f = {"tag": tag, "type": a.get("type", "text" if tag == "input" else tag).lower(),
                 "name": a.get("name", ""), "id": a.get("id", ""),
                 "required": "required" in a or a.get("aria-required") == "true",
                 "autocomplete": a.get("autocomplete", "")}
            if f["type"] != "hidden" or f["name"]:
                self._form["fields"].append(f)
            if f["type"] in ("checkbox", "radio") and "checked" in a:
                self._form["prechecked"].append({"name": f["name"], "id": f["id"], "value": a.get("value", "")})
        if tag == "label":
            self._in["label"] = True
        if tag == "select":
            self._select = {"name": a.get("name", ""), "id": a.get("id", ""), "options": []}
        if tag == "option" and self._select is not None:
            self._in["option"] = True
            self._select["options"].append(a.get("value", ""))

    def handle_endtag(self, tag):
        if tag == "title":
            self._in["title"] = False
        elif tag == "script":
            if self._script_type == "application/ld+json":
                self.jsonld.append("".join(self._script_buf))
            self._in["script"] = False
            self._script_type = None
        elif tag == "style":
            self._in["style"] = False
        elif tag == "noscript":
            self._in["noscript"] = False
        elif tag == "a" and self._a is not None:
            self._a["text"] = re.sub(r"\s+", " ", self._a["text"]).strip()
            self.links.append(self._a)
            if self._form is not None:
                self._form["links"].append(self._a)
            self._a = None
        elif tag == "form" and self._form is not None:
            self.forms.append(self._form)
            self._form = None
        elif tag == "label":
            self._in["label"] = False
        elif tag == "select" and self._select is not None:
            self.selects.append(self._select)
            self._select = None
        elif tag == "option":
            self._in["option"] = False

    def handle_data(self, data):
        if self._in["script"]:
            self._script_buf.append(data)
            return
        if self._in["style"]:
            return
        if self._in["title"]:
            self.title += data
        if self._a is not None:
            self._a["text"] += data
        if self._form is not None:
            self._form["text"] += " " + data
        if not self._in["noscript"]:
            self.text_parts.append(data)

    @property
    def text(self):
        return re.sub(r"\s+", " ", " ".join(self.text_parts))


# --------------------------------------------------------------------------------------
# Analysis helpers
# --------------------------------------------------------------------------------------

def host_key(netloc):
    h = netloc.lower().split("@")[-1].split(":")[0]
    return h[4:] if h.startswith("www.") else h


def same_origin(url, base_host):
    try:
        p = urllib.parse.urlsplit(url)
    except ValueError:
        return False
    return p.scheme in ("http", "https") and host_key(p.netloc) == base_host


def il_id_checksum(num):
    """Israeli 9-digit ID check-digit algorithm. Informational only: a failure is a hint, not proof."""
    if not re.fullmatch(r"\d{9}", num):
        return False
    total = 0
    for i, ch in enumerate(num):
        d = int(ch) * (1 if i % 2 == 0 else 2)
        total += d - 9 if d > 9 else d
    return total % 10 == 0


THREE_LETTER_TO_BCP47 = {"heb": "he", "eng": "en", "ara": "ar", "rus": "ru", "deu": "de", "ger": "de",
                         "fra": "fr", "fre": "fr", "spa": "es", "ita": "it", "por": "pt", "jpn": "ja",
                         "zho": "zh", "chi": "zh", "kor": "ko", "tur": "tr", "nld": "nl", "dut": "nl"}


def lang_note(lang, direction):
    """Accessibility lead: missing/invalid html lang, or RTL language without dir=rtl."""
    if not lang:
        return "missing html lang attribute (WCAG 3.1.1)"
    primary = lang.split("-")[0].lower()
    notes = []
    if primary in THREE_LETTER_TO_BCP47:
        notes.append(f"'{lang}' is not a valid BCP 47 code; use '{THREE_LETTER_TO_BCP47[primary]}' (WCAG 3.1.1)")
    if THREE_LETTER_TO_BCP47.get(primary, primary) in ("he", "ar", "fa", "ur") and (direction or "").lower() != "rtl":
        notes.append("RTL language but <html> has no dir=\"rtl\" (may be set on body/CSS; check in browser)")
    return "; ".join(notes) or None


def og_locale_note(parser):
    """og:locale is a weak signal: frameworks emit it per language variant automatically."""
    if not parser.og_locale:
        return None
    prim = lambda s: s.replace("-", "_").split("_")[0].lower()
    og = {prim(x) for x in parser.og_locale if x}
    hl = {prim(h["hreflang"]) for h in parser.hreflang if h.get("hreflang") and h["hreflang"] != "x-default"}
    if parser.html_lang:
        hl.add(prim(parser.html_lang))
    if og <= hl:
        return "weak signal: og:locale only mirrors the page's own language variants (likely auto-generated); do not count it as targeting"
    return "og:locale names a language not offered by the page's variants; check whether it is deliberate"


def detect_third_party(raw_lower):
    found = {}
    for name, (cat, pats) in THIRD_PARTY.items():
        for p in pats:
            hit = re.search(p, raw_lower) if any(c in p for c in "\\()[]") else (p in raw_lower)
            if hit:
                found[name] = cat
                break
    return found


def consent_mode_hints(raw):
    hints = []
    for m in re.finditer(r"gtag\(\s*['\"]consent['\"]\s*,\s*['\"](default|update)['\"]\s*,\s*(\{[^}]{0,400}\})", raw):
        hints.append({"command": m.group(1), "params": re.sub(r"\s+", " ", m.group(2))[:300]})
    return hints


def walk_jsonld(obj, acc):
    if isinstance(obj, list):
        for x in obj:
            walk_jsonld(x, acc)
        return
    if not isinstance(obj, dict):
        return
    t = obj.get("@type")
    types = t if isinstance(t, list) else [t]
    types = [str(x) for x in types if x]
    org_like = {"Organization", "Corporation", "LocalBusiness", "Store", "OnlineStore", "OnlineBusiness",
                "WebSite", "NewsMediaOrganization", "MedicalOrganization", "ProfessionalService"}
    if org_like & set(types):
        entry = {"type": types, "name": obj.get("name"), "url": obj.get("url")}
        for k in ("telephone", "email", "vatID", "taxID", "legalName", "areaServed", "address",
                  "contactPoint", "sameAs"):
            if k in obj:
                entry[k] = obj[k]
        if entry not in acc["organizations"]:
            acc["organizations"].append(entry)
    for k in ("priceCurrency", "currenciesAccepted"):
        if k in obj and obj[k]:
            acc["currencies"].add(str(obj[k]))
    for k in ("areaServed", "eligibleRegion", "shippingDestination", "applicableCountry", "addressCountry"):
        if k in obj and obj[k]:
            v = obj[k]
            acc["regions"].add(json.dumps(v, ensure_ascii=False)[:200] if not isinstance(v, str) else v)
    for v in obj.values():
        if isinstance(v, (dict, list)):
            walk_jsonld(v, acc)


def parse_cookie(sc):
    parts = [p.strip() for p in sc.split(";")]
    name = parts[0].split("=", 1)[0] if parts else ""
    attrs = {p.split("=", 1)[0].lower(): (p.split("=", 1)[1] if "=" in p else True) for p in parts[1:] if p}
    tracker = None
    for pref, who in TRACKER_COOKIE_PREFIXES.items():
        exact_only = pref in ("fr", "IDE")
        if name == pref or (not exact_only and name.startswith(pref)):
            tracker = who
            break
    return {"name": name, "domain": attrs.get("domain"), "path": attrs.get("path"),
            "expires": attrs.get("expires"), "max_age": attrs.get("max-age"),
            "secure": "secure" in attrs, "httponly": "httponly" in attrs,
            "samesite": attrs.get("samesite"), "known_tracker": tracker}


def classify_link(link):
    """Match legal-page keywords against link text/aria and the URL path+query (never the domain)."""
    try:
        sp = urllib.parse.urlsplit(link["href"])
        path = urllib.parse.unquote(sp.path + " " + sp.query)
    except ValueError:
        path = ""
    text = (link["text"] + " " + link.get("aria", "")).lower()
    if "://" in text or text.strip().startswith("www."):
        text = ""  # link text that is itself a URL: rely on the path rules only
    path = path.lower().replace("-", " ").replace("_", " ")
    cats = []
    for cat, words in LEGAL_PAGES.items():
        for w in words:
            if cat == "about" and w.isascii():
                in_text = re.search(r"\b" + re.escape(w) + r"\b", text) is not None
            else:
                in_text = w in text
            # short or generic words only count in link text, to avoid URL false positives
            in_path = cat != "about" and (
                (len(w) > 4 and w.replace("-", " ") in path)
                or re.search(r"(?:^|[/ ])" + re.escape(w) + r"(?:$|[/ .])", path) is not None)
            if in_text or in_path:
                cats.append(cat)
                break
    return cats


def link_target(page_url, href):
    h = (href or "").strip()
    if not h or h.startswith("#") or h.lower().startswith("javascript:"):
        return "(no URL: opens via JavaScript/modal; check in browser)"
    return urllib.parse.urljoin(page_url, h)[:200]


def find_ids(text):
    out = []
    seen = set()
    for label, pat, flags in ID_PATTERNS:
        for m in re.finditer(pat, text, flags):
            val = m.group(1).strip()
            key = (label, val)
            if key in seen:
                continue
            seen.add(key)
            item = {"type": label, "value": val, "context": text[max(0, m.start() - 40): m.end() + 20].strip()}
            if label.startswith("IL"):
                item["checksum_ok"] = il_id_checksum(val)
            out.append(item)
            if len(out) > 40:
                return out
    return out


def find_currencies(text):
    counts = {}
    for sym, code in CURRENCY_SYMBOLS.items():
        if sym == "$":
            n = len(re.findall(r"(?<![A-Za-z])\$\s?\d", text))
        elif sym.isalpha():
            n = len(re.findall(r"\b" + re.escape(sym) + r"\b", text))
        else:
            n = text.count(sym)
        if n:
            counts[f"{sym} ({code})"] = n
    for code in CURRENCY_CODES:
        n = len(re.findall(r"\b" + code + r"\b", text))
        if n:
            counts[code] = counts.get(code, 0) + n
    for w in HEBREW_CURRENCY_WORDS:
        n = text.count(w)
        if n:
            counts["ש\"ח (ILS)"] = counts.get("ש\"ח (ILS)", 0) + n
    return counts


def find_phones(text, links):
    codes = {}
    cands = [l["href"] for l in links if l["href"].lower().startswith("tel:")]
    cands += re.findall(r"(?<![\w+])\+\s?\d{1,3}[\s\-.()]*\d[\d\s\-.()]{5,}", text)
    samples = []
    for c in cands:
        digits = re.sub(r"[^\d+]", "", c.replace("tel:", ""))
        if digits.startswith("00"):
            digits = "+" + digits[2:]
        if not digits.startswith("+"):
            if re.fullmatch(r"0(?:5\d|[23489]|7\d)\d{7}", digits) or re.fullmatch(r"\*\d{4}", digits):
                codes["IL (local format)"] = codes.get("IL (local format)", 0) + 1
            elif re.fullmatch(r"1?8(?:00|33|44|55|66|77|88)\d{7}", digits):
                codes["US/CA toll-free"] = codes.get("US/CA toll-free", 0) + 1
            continue
        num = digits[1:]
        for length in (3, 2, 1):
            pref = num[:length]
            if pref in PHONE_CODES:
                key = f"+{pref} ({PHONE_CODES[pref]})"
                codes[key] = codes.get(key, 0) + 1
                if len(samples) < 6:
                    samples.append(c.replace("tel:", "")[:30])
                break
    # Israeli local numbers in visible text (03-1234567, 054-1234567, *1234)
    il_local = re.findall(r"(?<!\d)0(?:5\d|[23489]|7\d)[\-\s]?\d{3}[\-\s]?\d{4}(?!\d)", text)
    if il_local:
        codes["IL (local format)"] = codes.get("IL (local format)", 0) + len(il_local)
    return codes, samples


def find_switchers(parser, base_host):
    hints = set()
    for l in parser.links:
        if l.get("hreflang"):
            hints.add(f"link hreflang={l['hreflang']} -> {l['href'][:80]}")
        t = l["text"].strip().lower()
        if t and any(w == t or (len(w) > 4 and w in t) for w in SWITCHER_WORDS) and len(t) < 40:
            hints.add(f"link text '{l['text'][:40]}' -> {l['href'][:80]}")
        try:
            path = urllib.parse.urlsplit(l["href"]).path
        except ValueError:
            continue
        m = re.match(r"^/([a-z]{2}(?:[-_][a-zA-Z]{2})?)(?:/|$)", path)
        if m and m.group(1).split("-")[0].split("_")[0] in {
                "en", "he", "iw", "de", "fr", "es", "it", "pt", "ru", "ar", "ja", "ko", "zh", "nl", "pl",
                "tr", "sv", "da", "fi", "no", "cs", "hu", "ro", "el", "uk"} and (
                same_origin(urllib.parse.urljoin(f"https://{base_host}/", l["href"]), base_host)):
            hints.add(f"locale path /{m.group(1)}/")
        q = urllib.parse.urlsplit(l["href"]).query
        if re.search(r"(?:^|&)(lang|locale|country|region|currency)=", q) or re.search(
                r"(?:^|&)(?:l|hl|lng)=(?:en|eng|he|heb|ar|ara|ru|rus|de|fr|es|it|pt|ja|zh|ko)\b", q, re.I):
            hints.add(f"query switch: {q[:60]} -> {l['href'][:80]}")
    for s in parser.selects:
        nm = (s["name"] + " " + s["id"]).lower()
        if any(k in nm for k in ("country", "lang", "locale", "region", "currency", "shipping")):
            hints.add(f"select '{s['name'] or s['id']}' with {len(s['options'])} options: {', '.join(o for o in s['options'][:15] if o)}")
    return sorted(hints)[:40]


def find_geo_phrases(text):
    out = []
    for p in GEO_PHRASES:
        for m in re.finditer(p, text, re.I):
            snippet = m.group(0).strip()
            if snippet not in out:
                out.append(snippet[:140])
            if len(out) >= 15:
                return out
    return out


NEGATORS = ["לא", "ללא", "אין", "בלי", "no", "not", "without", "never", "don't", "dont", "nicht", "kein", "keine", "ohne"]


def marketing_hits(text_l):
    """Split marketing-wording hits into positive and negated (negator within 4 words before the term)."""
    pos, neg = [], []
    for w in MARKETING_WORDS:
        for m in re.finditer(re.escape(w), text_l):
            before = re.findall(r"[\w'’]+", text_l[max(0, m.start() - 60): m.start()])[-4:]
            if any(b in NEGATORS for b in before):
                if w not in neg:
                    neg.append(w)
            elif w not in pos:
                pos.append(w)
    neg = [w for w in neg if w not in pos]  # a positive hit elsewhere in the form wins
    return pos, neg


def analyse_forms(forms, page_url):
    out = []
    for f in forms:
        names = " ".join((x["name"] + " " + x["id"] + " " + x["type"]) for x in f["fields"]).lower()
        text_l = f["text"].lower()
        privacy_near = any("privacy" in classify_link(l) for l in f["links"]) or any(
            w in text_l for w in ("privacy", "פרטיות", "datenschutz", "confidentialit", "privacidad"))
        terms_near = any("terms" in classify_link(l) for l in f["links"]) or any(
            w in text_l for w in ("תקנון", "terms", "תנאי שימוש", "agb"))
        marketing_text, marketing_negated = marketing_hits(text_l)
        visible_fields = [x for x in f["fields"] if x["type"] not in ("hidden", "submit", "button", "image", "reset")]
        hidden_tracking = [x["name"] for x in f["fields"] if x["type"] == "hidden" and re.search(
            r"gclid|fbclid|fbp|utm_|_ga|ttclid|msclkid", x["name"], re.I)]
        kind = []
        if re.search(r"password", names):
            kind.append("login/signup")
        if re.search(r"email|mail", names):
            kind.append("email")
        if any(x["type"] == "tel" for x in f["fields"]) or re.search(
                r"phone|\btel\b|mobile|cell|נייד|טלפון", " ".join(x["name"] + " " + x["id"] for x in f["fields"]), re.I):
            kind.append("phone")
        if re.search(r"search|\bq\b|\bs\b", names) and len(visible_fields) <= 2:
            kind.append("search")
        out.append({
            "page": page_url,
            "action": f["action"][:150], "method": f["method"],
            "js_handled_likely": (not f["action"] and not f["method"]),
            "kind": kind or ["other"],
            "fields": [{k: x[k] for k in ("type", "name", "required")} for x in visible_fields][:30],
            "prechecked_boxes": f["prechecked"],
            "privacy_link_or_text_in_form": privacy_near,
            "terms_link_or_text_in_form": terms_near,
            "marketing_wording": marketing_text,
            "marketing_wording_negated": marketing_negated,
            "hidden_tracking_fields": hidden_tracking,
            "posts_to_http": f["action"].lower().startswith("http:"),
        })
    return out


# --------------------------------------------------------------------------------------
# Main collection
# --------------------------------------------------------------------------------------

def load_robots(fetcher, origin):
    info = {"url": origin + "/robots.txt", "status": None, "crawl_delay": None, "note": ""}
    rp = urllib.robotparser.RobotFileParser()
    r = fetcher.get(info["url"], headers={"Accept": "text/plain,*/*"}, max_bytes=500_000)
    info["status"] = r["status"]
    if r["error"]:
        info["note"] = f"robots.txt fetch error ({r['error']}); proceeding as allowed"
        rp.parse([])
    elif r["status"] in (401, 403):
        info["note"] = "robots.txt returned 401/403: treated as disallow all (standard behaviour)"
        rp.disallow_all = True
    elif r["status"] and r["status"] >= 400:
        info["note"] = "no robots.txt: everything allowed"
        rp.parse([])
    else:
        rp.parse(r["body"].splitlines())
        cd = rp.crawl_delay(UA_TOKEN)
        info["crawl_delay"] = cd
    return rp, info


def page_signals(resp):
    p = PageParser()
    try:
        p.feed(resp["body"])
        p.close()
    except Exception as e:  # malformed HTML should never stop the run
        p.text_parts.append("")
        resp.setdefault("parse_error", str(e))
    return p


def collect(start_url, max_pages, delay):
    if not re.match(r"^https?://", start_url, re.I):
        start_url = "https://" + start_url
    split = urllib.parse.urlsplit(start_url)
    base_host = host_key(split.netloc)
    origin = f"{split.scheme}://{split.netloc}"
    fetcher = Fetcher(delay)
    started = datetime.now(timezone.utc).isoformat(timespec="seconds")
    result = {
        "tool": f"collect_signals.py {VERSION}",
        "note": ("Passive HTML-only lead list. Trackers/banners injected by JavaScript are NOT visible here. "
                 "Confirm every finding in a real browser before reporting it."),
        "input_url": start_url, "started_utc": started, "user_agent": USER_AGENT,
        "robots": None, "home": {}, "pages": [], "skipped": [], "jurisdiction_signals": {},
        "legal_pages": {}, "third_parties": {}, "cookies_before_consent": [], "security": {},
        "forms": [], "well_known": {}, "probes": {}, "errors": [],
    }

    rp, robots_info = load_robots(fetcher, origin)
    result["robots"] = robots_info
    if robots_info.get("crawl_delay"):
        fetcher.delay = max(fetcher.delay, float(robots_info["crawl_delay"]))

    def allowed(u):
        try:
            return rp.can_fetch(UA_TOKEN, u)
        except Exception:
            return True

    if not allowed(start_url):
        result["errors"].append("robots.txt disallows the start URL for this agent; stopped without fetching it.")
        return result, fetcher

    home = fetcher.get(start_url)
    if home["error"] or not home["status"]:
        result["errors"].append(f"home fetch failed: {home['error']}")
        result["home"] = {"final_url": home["final_url"], "redirects": home["redirects"], "error": home["error"]}
        return result, fetcher

    final = home["final_url"]
    fsplit = urllib.parse.urlsplit(final)
    if host_key(fsplit.netloc) != base_host:
        result["errors"].append(f"start URL redirected to another host ({fsplit.netloc}); analysing that host")
        base_host = host_key(fsplit.netloc)
    origin = f"{fsplit.scheme}://{fsplit.netloc}"
    tld = base_host.rsplit(".", 1)[-1]
    second = base_host.rsplit(".", 2)[-2] if base_host.count(".") >= 1 else ""

    hp = page_signals(home)
    result["home"] = {
        "final_url": final, "status": home["status"], "redirects": home["redirects"],
        "content_type": home["headers"].get("content-type"), "title": hp.title.strip()[:200],
        "html_lang": hp.html_lang, "html_dir": hp.html_dir,
        "html_lang_note": lang_note(hp.html_lang, hp.html_dir),
        "content_language_header": home["headers"].get("content-language"),
        "vary": home["headers"].get("vary"),
        "server": home["headers"].get("server"), "length": len(home["body"]),
    }
    if home["status"] >= 400:
        result["errors"].append(f"home returned HTTP {home['status']} (bot protection or block?). "
                                "Signals below come from that response only; confirm in a real browser.")

    # cookies set by the server before any interaction (all hops + final)
    sc_all = []
    for hop in home["redirects"]:
        sc_all += [(hop["url"], c) for c in hop["set_cookie"]]
    sc_all += [(final, c) for c in home["set_cookie"]]
    result["cookies_before_consent"] = [dict(parse_cookie(c), set_by=u) for u, c in sc_all]

    # security headers
    hdr = home["headers"]
    present = {h: hdr.get(h) for h in SECURITY_HEADERS if hdr.get(h)}
    missing = [h for h in SECURITY_HEADERS if not hdr.get(h)]
    csp = hdr.get("content-security-policy", "")
    if "x-frame-options" in missing and "frame-ancestors" in csp:
        missing.remove("x-frame-options")
        present["x-frame-options"] = "(covered by CSP frame-ancestors)"
    result["security"] = {"final_scheme": fsplit.scheme, "headers_present": present, "headers_missing": missing}

    pages = [(final, home, hp)]
    visited = {final.split("#")[0].rstrip("/")}

    # Choose further pages with a priority queue that fills up to max_pages.
    # Priority: 0 alternate-locale homepage (hreflang / locale switcher, same origin),
    # 1 legal pages (LEGAL_PRIORITY order), 2 contact/signup/checkout-like, 3 any other internal link.
    # Links found on every fetched page feed the queue, so a locale homepage contributes its own legal pages.
    cand = {}          # normalized url -> (priority, order, url)
    order = [0]

    def add_cand(u, prio):
        u = u.split("#")[0]
        key = u.rstrip("/")
        if key in visited:
            return
        if key not in cand or prio < cand[key][0]:
            order[0] += 1
            cand[key] = (prio, order[0], u)

    def harvest(page_url, parser, is_home=False):
        if is_home:
            for h in parser.hreflang:
                if h.get("href") and (h.get("hreflang") or "").lower() != "x-default":
                    add_cand(urllib.parse.urljoin(page_url, h["href"]), 0)
        for l in parser.links:
            href = (l["href"] or "").strip()
            if not href or href.startswith("#"):
                continue
            absu = urllib.parse.urljoin(page_url, href)
            if not same_origin(absu, base_host):
                continue
            path = urllib.parse.urlsplit(absu).path.lower()
            cats = classify_link(l)
            if l.get("hreflang") or re.match(r"^/(?:en|he|iw|de|fr|es|it|pt|ru|ar|ja|ko|zh|nl|pl|tr)/?$", path):
                add_cand(absu, 0)
            elif cats:
                best = min(LEGAL_PRIORITY.index(c) for c in cats if c in LEGAL_PRIORITY) if any(
                    c in LEGAL_PRIORITY for c in cats) else len(LEGAL_PRIORITY)
                add_cand(absu, 1 + best / 100)
            elif re.search(r"contact|signup|sign-up|register|checkout|pricing|demo|quote|book|subscribe|"
                           r"צור-קשר|הרשמה|הזמנה|תמחור", urllib.parse.unquote(path)):
                add_cand(absu, 2)
            else:
                add_cand(absu, 3 + min(path.count("/"), 6) / 10)

    harvest(final, hp, is_home=True)

    while cand and len(pages) < max_pages:
        key, (prio, _o, u) = min(cand.items(), key=lambda kv: (kv[1][0], kv[1][1]))
        del cand[key]
        if key in visited:
            continue
        visited.add(key)
        low = u.lower()
        if any(s in low for s in SKIP_URL_PARTS) or urllib.parse.urlsplit(low).path.endswith(SKIP_EXT):
            result["skipped"].append({"url": u, "reason": "non-HTML or state-changing link"})
            continue
        if not allowed(u):
            result["skipped"].append({"url": u, "reason": "disallowed by robots.txt"})
            continue
        r = fetcher.get(u)
        if r["error"] or not r["status"]:
            result["errors"].append(f"{u}: {r['error']}")
            continue
        if "html" not in (r["headers"].get("content-type") or "html"):
            result["skipped"].append({"url": u, "reason": f"content-type {r['headers'].get('content-type')}"})
            continue
        visited.add(r["final_url"].split("#")[0].rstrip("/"))
        pp = page_signals(r)
        pages.append((r["final_url"], r, pp))
        harvest(r["final_url"], pp)

    # aggregate per page
    all_text = []
    third = {}
    jsonld_acc = {"organizations": [], "currencies": set(), "regions": set()}
    legal_found = {}
    jsonld_seen = set()
    pdfs = set()
    for url, resp, p in pages:
        raw_lower = resp["body"].lower()
        for name, cat in detect_third_party(raw_lower).items():
            third.setdefault(name, {"category": cat, "pages": []})
            if url not in third[name]["pages"]:
                third[name]["pages"].append(url)
        for blob in p.jsonld:
            try:
                obj = json.loads(blob.strip())
                sig = json.dumps(obj, sort_keys=True, ensure_ascii=False)
                if sig in jsonld_seen:
                    continue
                jsonld_seen.add(sig)
                walk_jsonld(obj, jsonld_acc)
            except (ValueError, TypeError):
                continue
        all_text.append(p.text)
        for l in p.links:
            href = urllib.parse.urljoin(url, l["href"])
            if href.lower().split("?")[0].endswith(".pdf"):
                pdfs.add(href)
            for c in classify_link(l):
                legal_found.setdefault(c, [])
                entry = {"text": l["text"][:80] or l.get("aria", "")[:80], "href": link_target(url, l["href"]),
                         "on_page": url}
                if entry["href"] not in [e["href"] for e in legal_found[c]] and len(legal_found[c]) < 5:
                    legal_found[c].append(entry)
        result["forms"] += analyse_forms(p.forms, url)
        result["pages"].append({
            "url": url, "status": resp["status"], "title": p.title.strip()[:150], "html_lang": p.html_lang,
            "html_dir": p.html_dir, "length": len(resp["body"]),
            "consent_mode_calls": consent_mode_hints(resp["body"]),
        })

    text = " ".join(all_text)
    third_sorted = dict(sorted(third.items(), key=lambda kv: kv[1]["category"]))
    result["third_parties"] = third_sorted
    result["pdf_links"] = sorted(pdfs)[:20]

    # jurisdiction signals
    phones, phone_samples = find_phones(text, hp.links)
    meta = hp.meta
    result["jurisdiction_signals"] = {
        "host": base_host, "tld": tld,
        "tld_country": TLD_COUNTRY.get(tld) or (TLD_COUNTRY.get(second) if tld in ("uk",) else None),
        "html_lang": hp.html_lang, "html_dir": hp.html_dir,
        "hreflang": hp.hreflang[:40], "og_locale": hp.og_locale[:10],
        "og_locale_note": og_locale_note(hp),
        "meta_price_currency": (meta.get("product:price:currency", []) + meta.get("og:price:currency", [])
                                + meta.get("pricecurrency", []))[:10],
        "jsonld_organizations": jsonld_acc["organizations"][:8],
        "jsonld_currencies": sorted(jsonld_acc["currencies"]),
        "jsonld_regions": sorted(jsonld_acc["regions"])[:20],
        "currency_mentions": find_currencies(text),
        "phone_country_codes": phones, "phone_samples": phone_samples,
        "company_or_tax_id_candidates": find_ids(text),
        "country_language_switcher_hints": find_switchers(hp, base_host),
        "geo_phrases": find_geo_phrases(text),
    }

    # legal pages found / expected
    js = result["jurisdiction_signals"]
    expected = {"privacy": "baseline", "terms": "baseline", "contact": "baseline"}
    cur = " ".join(js["currency_mentions"].keys()) + " " + " ".join(js["jsonld_currencies"])
    lang = (hp.html_lang or "").lower()
    il_signal = lang.startswith("he") or tld == "il" or "ILS" in cur or "NIS" in cur
    if il_signal:
        expected["accessibility"] = "Israel signal (Hebrew / .il / ILS): accessibility statement"
        expected["cancellation"] = "Israel signal: s.14ט homepage cancellation link (if transactions online)"
    if lang.startswith("de") or tld in ("de", "at"):
        expected["imprint"] = "German-language / .de / .at site: Impressum"
    elif any((h.get("hreflang") or "").lower().startswith("de") for h in hp.hreflang):
        expected["imprint"] = "hreflang de-* alternate exists: check that the German version has an Impressum"
    if lang.startswith("fr") or tld == "fr":
        expected["imprint"] = "French signal: mentions légales"
    if "USD" in cur or tld == "us" or "+1 (US/CA)" in phones:
        expected["do_not_sell"] = "US signal: 'Do Not Sell or Share' link (only if CCPA/state law applies)"
    shop_signal = any(n in third for n in ("Shopify", "WooCommerce", "Stripe.js", "PayPal SDK")) or re.search(
        r"\b(add to cart|checkout|הוספה לסל|הוסף לסל|לקופה|in den warenkorb|ajouter au panier)\b", text, re.I)
    if shop_signal:
        expected["returns"] = "shop signal: returns/refund policy"
        expected["shipping"] = "shop signal: shipping policy"
        expected.setdefault("cancellation", "shop signal: cancellation / withdrawal information")
    price_re = r"(?:₪|€|£|\$)\s?\d|\d[\d,.]*\s?(?:₪|€|£|\$|ש\"ח|ש״ח|שקל|nis|usd|eur)\b"
    commerce_signal = bool(shop_signal or js["jsonld_currencies"] or js["meta_price_currency"]
                           or re.search(price_re, text, re.I))
    not_expected = {}
    if not commerce_signal:
        for k in ("cancellation", "returns", "shipping"):
            if k in expected:
                not_expected[k] = "not expected (no commerce signals: no prices/cart/checkout/add-to-cart seen)"
                del expected[k]
    cats_found = [v["category"] for v in third.values()]
    if any(c in ("ads", "analytics", "session-replay") for c in cats_found) and "cmp" not in cats_found:
        expected["cookies"] = "trackers found in HTML and no CMP detected: cookie / tracking notice"
    result["legal_pages"] = {
        "found": legal_found,
        "expected_missing": {k: v for k, v in expected.items() if k not in legal_found},
        "not_expected_no_commerce_signals": {k: v for k, v in not_expected.items() if k not in legal_found},
        "commerce_signals": commerce_signal,
        "note": "Matching is by link text/URL keywords on crawled pages only; a page may exist under another name.",
    }

    # forms over http
    if any(f["posts_to_http"] for f in result["forms"]):
        result["security"]["forms_posting_to_http"] = [f["action"] for f in result["forms"] if f["posts_to_http"]]

    # http -> https redirect check (one request)
    if fsplit.scheme == "https":
        http_url = f"http://{fsplit.netloc}/"
        if allowed(http_url):
            r = fetcher.get(http_url, read_body=False)
            result["security"]["http_redirects_to"] = r["final_url"] if not r["error"] else f"error: {r['error']}"

    # well-known files
    for path in ("/.well-known/gpc.json", "/.well-known/security.txt"):
        u = origin + path
        if not allowed(u):
            result["well_known"][path] = "disallowed by robots.txt"
            continue
        r = fetcher.get(u, headers={"Accept": "application/json,text/plain,*/*"}, max_bytes=50_000)
        ok = r["status"] == 200 and "<html" not in r["body"][:500].lower()
        result["well_known"][path] = {"status": r["status"], "present": ok,
                                      "content": r["body"][:400] if ok else None}

    # probes: Sec-GPC and Accept-Language (homepage only)
    def summarise(r):
        if r["error"]:
            return {"error": r["error"]}
        p = page_signals(r)
        return {"status": r["status"], "final_url": r["final_url"], "html_lang": p.html_lang,
                "content_language": r["headers"].get("content-language"), "title": p.title.strip()[:100],
                "length": len(r["body"]), "set_cookie_names": [parse_cookie(c)["name"] for c in r["set_cookie"]],
                "third_parties": sorted(detect_third_party(r["body"].lower()).keys())}

    base_probe = summarise(home)
    gpc = fetcher.get(final, headers={"Sec-GPC": "1"})
    g = summarise(gpc)
    result["probes"]["sec_gpc"] = {
        "with_gpc": g,
        "differences": {k: {"default": base_probe.get(k), "gpc": g.get(k)} for k in
                        ("status", "final_url", "set_cookie_names", "third_parties") if base_probe.get(k) != g.get(k)},
        "note": "Most sites honour GPC in JavaScript; no difference here does NOT mean GPC is ignored.",
    }
    al = {}
    for lang_hdr in ACCEPT_LANG_PROBES:
        r = fetcher.get(final, headers={"Accept-Language": lang_hdr})
        s = summarise(r)
        al[lang_hdr.split(",")[0]] = {k: s.get(k) for k in ("status", "final_url", "html_lang", "content_language", "title", "length", "error") if k in s}
    langs = {v.get("html_lang") for v in al.values()} | {v.get("final_url") for v in al.values()}
    result["probes"]["accept_language"] = {"results": al, "varies": len(langs) > 2,
                                           "vary_header": home["headers"].get("vary")}

    result["requests_made"] = fetcher.count
    result["finished_utc"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    return result, fetcher


# --------------------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------------------

def print_summary(r, out_path):
    p = print
    p("=" * 72)
    p(f"Compliance signals for {r['input_url']}")
    p("Lead list only: confirm in a real browser (JS-injected trackers/banners are invisible here).")
    p("=" * 72)
    for e in r.get("errors", []):
        p(f"[!] {e}")
    h = r.get("home") or {}
    if h:
        chain = " -> ".join([x["url"] for x in h.get("redirects", [])] + [h.get("final_url", "")])
        p(f"Final URL:      {h.get('final_url')}  (HTTP {h.get('status')})")
        if h.get("redirects"):
            p(f"Redirects:      {chain}")
        p(f"Title:          {h.get('title')}")
        p(f"html lang/dir:  {h.get('html_lang')} / {h.get('html_dir')}")
        if h.get("html_lang_note"):
            p(f"[a11y lead]     {h['html_lang_note']}")
    js = r.get("jurisdiction_signals") or {}
    if js:
        p("-- Jurisdiction signals --")
        p(f"TLD:            .{js.get('tld')} -> {js.get('tld_country')}")
        if js.get("hreflang"):
            p(f"hreflang:       {', '.join(x['hreflang'] for x in js['hreflang'][:15])}")
        if js.get("og_locale"):
            p(f"og:locale:      {', '.join(js['og_locale'])}  [{js.get('og_locale_note')}]")
        if js.get("currency_mentions"):
            p(f"Currencies:     {js['currency_mentions']}")
        if js.get("jsonld_currencies"):
            p(f"JSON-LD curr.:  {js['jsonld_currencies']}")
        if js.get("jsonld_regions"):
            p(f"JSON-LD region: {js['jsonld_regions'][:6]}")
        for o in js.get("jsonld_organizations", [])[:3]:
            addr = o.get("address")
            p(f"JSON-LD org:    {o.get('name')} {('| ' + json.dumps(addr, ensure_ascii=False)[:120]) if addr else ''}")
        if js.get("phone_country_codes"):
            p(f"Phone codes:    {js['phone_country_codes']}")
        for c in js.get("company_or_tax_id_candidates", [])[:8]:
            chk = "" if "checksum_ok" not in c else f" (checksum {'ok' if c['checksum_ok'] else 'FAILS'})"
            p(f"ID candidate:   {c['type']}: {c['value']}{chk}")
        for s in js.get("country_language_switcher_hints", [])[:6]:
            p(f"Switcher hint:  {s}")
        for g in js.get("geo_phrases", [])[:5]:
            p(f"Geo phrase:     {g}")
    lp = r.get("legal_pages") or {}
    if lp:
        p("-- Legal pages --")
        for cat, items in lp.get("found", {}).items():
            p(f"found {cat:<15} {items[0]['text'][:40]!s:<42} {items[0]['href'][:70]}")
        for cat, why in lp.get("expected_missing", {}).items():
            p(f"MISSING {cat:<13} ({why})")
        for cat, why in lp.get("not_expected_no_commerce_signals", {}).items():
            p(f"n/a     {cat:<13} ({why})")
    tp = r.get("third_parties") or {}
    if tp:
        p("-- Third parties seen in HTML source --")
        for name, v in tp.items():
            p(f"{v['category']:<15} {name}")
    cookies = r.get("cookies_before_consent") or []
    if cookies:
        p("-- Cookies set by server on first response (before any consent) --")
        for c in cookies[:20]:
            flags = ",".join(f for f, on in (("Secure", c["secure"]), ("HttpOnly", c["httponly"])) if on)
            p(f"{c['name']:<28} {('TRACKER:' + c['known_tracker']) if c['known_tracker'] else '':<20} {flags} SameSite={c['samesite']}")
    sec = r.get("security") or {}
    if sec:
        p("-- Security --")
        p(f"Scheme: {sec.get('final_scheme')}  http->{sec.get('http_redirects_to', 'n/a')}")
        p(f"Missing headers: {', '.join(sec.get('headers_missing', [])) or 'none'}")
        if sec.get("forms_posting_to_http"):
            p(f"[!] Forms posting to http: {sec['forms_posting_to_http']}")
    forms = [f for f in r.get("forms", []) if "search" not in f["kind"]]
    if forms:
        p("-- Forms (not submitted; identical forms on several pages shown once) --")
        seen = {}
        for f in forms:
            sig = (f["action"], tuple((x["type"], x["name"]) for x in f["fields"]))
            seen.setdefault(sig, []).append(f)
        for group in list(seen.values())[:10]:
            f = group[0]
            pre = f" PRECHECKED={len(f['prechecked_boxes'])}" if f["prechecked_boxes"] else ""
            mkt = f" marketing={f['marketing_wording']}" if f["marketing_wording"] else ""
            if f.get("marketing_wording_negated"):
                mkt += f" marketing_NEGATED={f['marketing_wording_negated']}"
            where = f["page"][:60] + (f" (+{len(group) - 1} more pages)" if len(group) > 1 else "")
            p(f"{'/'.join(f['kind']):<18} fields={len(f['fields'])} privacy_near={f['privacy_link_or_text_in_form']}{pre}{mkt}  on {where}")
    wk = r.get("well_known") or {}
    for path, v in wk.items():
        state = v if isinstance(v, str) else ("present" if v.get("present") else f"absent (HTTP {v.get('status')})")
        p(f"{path:<28} {state}")
    pr = r.get("probes") or {}
    if pr.get("sec_gpc"):
        d = pr["sec_gpc"]["differences"]
        p(f"Sec-GPC: 1 probe: {'differences: ' + ', '.join(d.keys()) if d else 'no server-side difference'}")
    if pr.get("accept_language"):
        al = pr["accept_language"]
        p(f"Accept-Language probe: varies={al['varies']} (Vary: {al.get('vary_header')})")
        for k, v in al["results"].items():
            p(f"  {k:<6} lang={v.get('html_lang')} -> {str(v.get('final_url'))[:70]}")
    p("-" * 72)
    p(f"Pages fetched: {len(r.get('pages', []))}  Requests: {r.get('requests_made')}  JSON: {out_path}")


def main():
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description="Passive compliance signal collector (GET-only, robots-aware).")
    ap.add_argument("url")
    ap.add_argument("--max-pages", type=int, default=8, help="max HTML pages to crawl (default 8)")
    ap.add_argument("--delay", type=float, default=1.5, help="seconds between requests (default 1.5)")
    ap.add_argument("--out", default=None, help="output JSON path (default signals-<host>.json)")
    args = ap.parse_args()
    if args.max_pages < 1:
        args.max_pages = 1
    if args.delay < 1.0:
        args.delay = 1.0  # stay polite even if asked otherwise

    result, _ = collect(args.url, args.max_pages, args.delay)
    host = host_key(urllib.parse.urlsplit(result["input_url"]).netloc) or "site"
    out = args.out or f"signals-{re.sub(r'[^a-zA-Z0-9.-]', '_', host)}.json"
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, indent=2, default=list)
    print_summary(result, out)
    return 0 if not result.get("errors") or result.get("pages") else 1


if __name__ == "__main__":
    sys.exit(main())
