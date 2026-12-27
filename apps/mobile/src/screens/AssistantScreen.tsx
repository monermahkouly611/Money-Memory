import { useState } from "react";
import { TextInput, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { answerFor, needsMonthNote, type Answer } from "../lib/assistant";
import { todayISO } from "../lib/dates";
import {
  amountInQuestion,
  classify,
  FIRST_QUESTIONS,
  HOW_QUESTIONS,
  MORE_QUESTIONS,
  type Intent,
} from "../lib/questions";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { usePlan } from "../state/PlanProvider";
import { radius, spacing } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { AssistantAnswer, questionLabel } from "../ui/AssistantAnswer";
import { Header } from "../ui/kit";
import { AppText, Button, Card, Chip, ChipRow, ErrorState, LoadingState, Row, Screen, useDir } from "../ui/primitives";

interface Turn {
  id: number;
  question: string;
  answer: Answer;
  monthNote: boolean;
}

export function AssistantScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const dir = useDir();
  const nav = useNav();
  const entries = useEntries();
  const plan = usePlan();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [showMore, setShowMore] = useState(false);
  // Answers from half-loaded data would be wrong, so no question is taken until everything is here.
  const loading = entries.loading || plan.loading;
  const loadError = entries.loadError || plan.loadError;

  function add(question: string, answer: Answer, monthNote = false) {
    setTurns((prev) => [...prev, { id: prev.length, question, answer, monthNote }]);
  }

  function ask(question: string, intent: Intent) {
    const today = todayISO();
    const { obligations, transactions } = entries;
    const { budgets, goals } = plan;
    const data = { today, obligations, transactions, budgets, goals };
    add(question, answerFor(intent, data, amountInQuestion(question)), needsMonthNote(question, intent, today));
  }

  function send() {
    const question = text.trim();
    if (question.length === 0) return;
    setText("");
    const found = classify(question);
    if (found.kind === "match") ask(question, found.intent);
    else add(question, { intent: found.kind, nearest: found.nearest });
  }

  function retry() {
    if (entries.loadError) entries.retry();
    if (plan.loadError) plan.retry();
  }

  function chips(intents: readonly Intent[]) {
    return (
      <ChipRow>
        {intents.map((intent) => (
          <Chip key={intent} label={questionLabel(intent, t)} selected={false} onPress={() => ask(questionLabel(intent, t), intent)} />
        ))}
        {!showMore && intents === FIRST_QUESTIONS ? (
          <Chip label={t("assistant.more")} selected={false} onPress={() => setShowMore(true)} />
        ) : null}
      </ChipRow>
    );
  }

  return (
    <Screen>
      <Header title={t("assistant.title")} subtitle={t("assistant.subtitle")} onBack={() => nav.setTab("home")} onAccount={() => nav.push({ name: "account" })} />
      <Card style={styles.intro}>
        <AppText>{t("assistant.hello")}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {t("assistant.onDevice")}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {t("forecast.disclaimer")}
        </AppText>
      </Card>

      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}

      {turns.map((turn) => (
        <View key={turn.id} style={styles.turn}>
          <View style={[styles.question, dir.rtl ? styles.alignEnd : styles.alignStart]}>
            <AppText color={colors.onPrimary}>{turn.question}</AppText>
          </View>
          <Card>
            <AssistantAnswer answer={turn.answer} monthNote={turn.monthNote} onAsk={ask} />
          </Card>
        </View>
      ))}

      {loading || loadError ? null : (
        <>
          <AppText variant="label" color={colors.textMuted}>
            {t("assistant.try")}
          </AppText>
          {chips(FIRST_QUESTIONS)}
          {showMore ? chips(MORE_QUESTIONS) : null}
          {showMore ? (
            <AppText variant="label" color={colors.textMuted}>
              {t("assistant.howTitle")}
            </AppText>
          ) : null}
          {showMore ? chips(HOW_QUESTIONS) : null}

          <Row style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={t("assistant.placeholder")}
              placeholderTextColor={colors.textSubtle}
              accessibilityLabel={t("assistant.placeholder")}
              onSubmitEditing={send}
              returnKeyType="send"
              style={[styles.input, dir.textAlign]}
            />
            <View style={styles.send}>
              <Button small label={t("assistant.send")} onPress={send} disabled={text.trim().length === 0} />
            </View>
          </Row>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  intro: { backgroundColor: colors.accentSoft },
  turn: { gap: spacing.sm },
  question: { backgroundColor: colors.accent, borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, maxWidth: "85%" },
  alignStart: { alignSelf: "flex-start" },
  alignEnd: { alignSelf: "flex-end" },
  inputRow: { alignItems: "center", gap: spacing.sm },
  send: { flexShrink: 0 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
  },
}));
