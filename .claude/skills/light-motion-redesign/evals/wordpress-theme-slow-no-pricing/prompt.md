---
tags: [skill-creator]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Our clinic runs a classic WordPress theme (wp-content/themes/clinic, our own theme, not a parent theme). Can you swap its design for the light motion template with the scroll animations? I can't answer questions today, so:
- all sections
- full typography change
- keep our pink #d6336c as the accent, everything else from the template
- keep all the wording
- animate everything except the prices table section
- slower tempo than the video, and lighter transitions between sections
- no smooth scroll library

Input files: wp-content/themes/clinic/style.css, wp-content/themes/clinic/functions.php, wp-content/themes/clinic/header.php, wp-content/themes/clinic/footer.php, wp-content/themes/clinic/front-page.php
