import { useEffect, useState } from "react";
import { Input, Modal, Radio, Segmented, Select, message } from "antd";
import { downloadQuizPdf, emailQuizPdf } from "../../api/quizzes.ts";
import {
  QUIZ_EXPORT_MAX_RECIPIENTS,
  QUIZ_EXPORT_MESSAGE_MAX,
  type QuizExportVariant,
} from "../../types/quiz.ts";

interface Props {
  open: boolean;
  quizId: string;
  onClose: () => void;
}

type Mode = "download" | "email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VARIANTS: { value: QuizExportVariant; label: string; hint: string }[] = [
  { value: "student", label: "Student sheet", hint: "Questions only, with answer blanks." },
  { value: "key", label: "Answer key", hint: "Correct answers, explanations and sources." },
  { value: "both", label: "Both", hint: "Student sheet, then the answer key." },
];

const emailErrorMessage = (err: unknown): string =>
  (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
  "Failed to send";

export const ExportQuizModal = ({ open, quizId, onClose }: Props) => {
  const [variant, setVariant] = useState<QuizExportVariant>("student");
  const [mode, setMode] = useState<Mode>("download");
  const [recipients, setRecipients] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setVariant("student");
      setMode("download");
      setRecipients([]);
      setNote("");
      setBusy(false);
    }
  }, [open]);

  const invalidRecipients = recipients.filter((r) => !EMAIL_RE.test(r.trim()));

  const handleDownload = async () => {
    setBusy(true);
    try {
      await downloadQuizPdf(quizId, variant);
      onClose();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Download failed");
    } finally {
      setBusy(false);
    }
  };

  const handleEmail = async () => {
    if (invalidRecipients.length > 0) {
      message.error(`Invalid email address: ${invalidRecipients[0]}`);
      return;
    }
    if (recipients.length > QUIZ_EXPORT_MAX_RECIPIENTS) {
      message.error(`Too many recipients (max ${QUIZ_EXPORT_MAX_RECIPIENTS})`);
      return;
    }
    setBusy(true);
    try {
      const { sent } = await emailQuizPdf(quizId, {
        variant,
        recipients,
        message: note.trim() || undefined,
      });
      message.success(`Sent to ${sent} recipient${sent === 1 ? "" : "s"}`);
      onClose();
    } catch (err) {
      message.error(emailErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Export quiz"
      open={open}
      onCancel={onClose}
      onOk={mode === "download" ? handleDownload : handleEmail}
      okText={mode === "download" ? "Download" : "Send"}
      okButtonProps={{ loading: busy, "data-testid": "quiz-export-submit" }}
      confirmLoading={busy}
      destroyOnHidden
    >
      <div className="flex flex-col gap-5 py-2">
        <div>
          <div className="text-[0.8rem] font-semibold text-[var(--color-text)] mb-2">
            Variant
          </div>
          <Radio.Group
            className="flex flex-col gap-3"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
          >
            {VARIANTS.map((v) => (
              <div key={v.value}>
                <Radio value={v.value} className="text-[var(--color-text)]">
                  {v.label}
                </Radio>
                <div className="ml-6 text-[0.72rem] text-[var(--color-text-secondary)]">
                  {v.hint}
                </div>
              </div>
            ))}
          </Radio.Group>
        </div>

        <div>
          <div className="text-[0.8rem] font-semibold text-[var(--color-text)] mb-2">
            Delivery
          </div>
          <Segmented<Mode>
            value={mode}
            onChange={setMode}
            options={[
              { value: "download", label: "Download" },
              { value: "email", label: "Email" },
            ]}
          />
        </div>

        {mode === "download" ? (
          <div className="text-[0.85rem] text-[var(--color-text-secondary)]">
            Downloads a printable PDF of the selected variant.
          </div>
        ) : (
          <>
            <div>
              <div className="text-[0.8rem] font-semibold text-[var(--color-text)] mb-2">
                Recipients
              </div>
              <Select
                mode="tags"
                className="w-full"
                placeholder="Leave empty to send to yourself"
                value={recipients}
                onChange={setRecipients}
                tokenSeparators={[",", " ", ";"]}
                open={false}
                suffixIcon={null}
                aria-label="Recipients"
                status={invalidRecipients.length > 0 ? "error" : undefined}
              />
              <div className="mt-1 text-[0.72rem] text-[var(--color-text-secondary)]">
                {invalidRecipients.length > 0
                  ? `Not a valid email: ${invalidRecipients[0]}`
                  : "Emailing external recipients may be disabled by the server."}
              </div>
            </div>
            <div>
              <div className="text-[0.8rem] font-semibold text-[var(--color-text)] mb-2">
                Message (optional)
              </div>
              <Input.TextArea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={QUIZ_EXPORT_MESSAGE_MAX}
                rows={3}
                placeholder="A short note to include in the email"
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
