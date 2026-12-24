import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/lib/i18n";
import {
  useBlock,
  useEditMessage,
  useMarkRead,
  useReportMessage,
  useSendMessage,
  useThread,
  useUnsendMessage,
  type ConversationSummary,
  type ThreadMessage,
} from "@/lib/messages";

const SMALL_BUTTON =
  "btn-3d inline-flex items-center rounded border border-border bg-card px-1.5 py-0 text-[0.65rem] leading-4 font-medium text-card-foreground hover:bg-accent";

/** Clock time of a message in the reader's own timezone, e.g. "17:10". */
export function clockTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** One conversation: its messages, a reply box, and edit / unsend / report / block. */
export function Thread({ conversation, myId }: { conversation: ConversationSummary; myId: string }) {
  const { t } = useLanguage();
  const { data: messages = [] } = useThread(conversation.id);
  const send = useSendMessage(conversation.id);
  const edit = useEditMessage(conversation.id);
  const unsend = useUnsendMessage(conversation.id);
  const markRead = useMarkRead();
  const block = useBlock();
  const report = useReportMessage();
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [confirmingUnsend, setConfirmingUnsend] = useState<string | null>(null);
  const [reporting, setReporting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const newest = messages[messages.length - 1]?.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
    if (conversation.unread > 0) markRead.mutate(conversation.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newest]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!body.trim()) return;
    send.mutate(body, {
      onSuccess: () => setBody(""),
      onError: (error) => toast.error(error.message),
    });
  };

  const saveEdit = (message: ThreadMessage) => {
    if (!editing || !editing.text.trim()) return;
    edit.mutate(
      { messageId: message.id, body: editing.text },
      {
        onSuccess: () => setEditing(null),
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <section className="flex h-[72vh] min-h-96 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <header className="flex items-center gap-3 border-b border-border bg-pitch px-4 py-3 text-pitch-foreground">
        <Link
          to="/messages"
          className="btn-3d inline-flex items-center rounded border border-pitch-foreground/40 bg-pitch-foreground/10 px-3 py-1 text-sm text-pitch-foreground hover:bg-pitch-foreground/15 md:hidden"
        >
          {t("messages.back")}
        </Link>
        <p className="min-w-0 flex-1 truncate font-display text-xl uppercase tracking-wide">{conversation.otherName}</p>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="btn-3d bg-pitch-foreground/10 text-pitch-foreground hover:bg-pitch-foreground/15"
          onClick={() => block.mutate({ userId: conversation.otherId, block: !conversation.blockedByMe })}
        >
          {conversation.blockedByMe ? t("messages.unblock") : t("messages.block")}
        </Button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto bg-background/60 px-4 py-4">
        {messages.map((message) => {
          const mine = message.sender_id === myId;
          const unsent = message.unsent_at !== null;
          const isEditing = editing?.id === message.id;
          return (
            <div key={message.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              {isEditing ? (
                <div className="w-full max-w-[85%] space-y-2">
                  <Textarea
                    value={editing.text}
                    onChange={(event) => setEditing({ id: message.id, text: event.target.value })}
                    rows={2}
                    maxLength={2000}
                    className="min-h-0 resize-none"
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setEditing(null)}>
                      {t("messages.cancel")}
                    </Button>
                    <Button type="button" size="sm" onClick={() => saveEdit(message)} disabled={edit.isPending}>
                      {t("messages.save")}
                    </Button>
                  </div>
                </div>
              ) : (
                <p
                  className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm shadow-card ${
                    unsent
                      ? "border border-dashed border-border italic text-muted-foreground"
                      : mine
                        ? "btn-3d bg-pitch text-pitch-foreground"
                        : "border border-border bg-card text-card-foreground"
                  }`}
                >
                  {unsent ? t("messages.unsent") : message.body}
                </p>
              )}

              <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem] text-muted-foreground">
                <span className="text-[oklch(0.7_0.14_150)]">
                  {t("messages.delivered").replace("{time}", clockTime(message.created_at))}
                </span>
                {message.edited_at && !unsent ? <span>· {t("messages.edited")}</span> : null}
                {mine && !unsent && !isEditing ? (
                  <>
                    <button
                      type="button"
                      className={SMALL_BUTTON}
                      onClick={() => setEditing({ id: message.id, text: message.body })}
                    >
                      {t("messages.edit")}
                    </button>
                    {confirmingUnsend === message.id ? (
                      <span className="flex items-center gap-2">
                        {t("messages.unsendConfirm")}
                        <button
                          type="button"
                          className={`${SMALL_BUTTON} text-destructive`}
                          onClick={() =>
                            unsend.mutate(message.id, {
                              onSuccess: () => setConfirmingUnsend(null),
                              onError: (error) => toast.error(error.message),
                            })
                          }
                        >
                          {t("messages.unsendYes")}
                        </button>
                        <button type="button" className={SMALL_BUTTON} onClick={() => setConfirmingUnsend(null)}>
                          {t("messages.cancel")}
                        </button>
                      </span>
                    ) : (
                      <button type="button" className={SMALL_BUTTON} onClick={() => setConfirmingUnsend(message.id)}>
                        {t("messages.unsend")}
                      </button>
                    )}
                  </>
                ) : null}
                {!mine && !unsent ? (
                  <button type="button" className={SMALL_BUTTON} onClick={() => setReporting(message.id)}>
                    {t("messages.report")}
                  </button>
                ) : null}
              </span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {conversation.blockedByMe ? (
        <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">{t("messages.blockedNote")}</p>
      ) : (
        <form onSubmit={submit} className="flex items-end gap-2 border-t border-border bg-card p-3">
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit(event);
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder={t("messages.reply")}
            className="min-h-0 flex-1 resize-none"
          />
          <Button type="submit" disabled={send.isPending || !body.trim()}>
            {t("messages.send")}
          </Button>
        </form>
      )}

      <Dialog open={reporting !== null} onOpenChange={(open) => !open && setReporting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("messages.reportTitle")}</DialogTitle>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={4}
            maxLength={500}
            placeholder={t("messages.reportWhy")}
          />
          <Button
            disabled={report.isPending || reason.trim().length < 3}
            onClick={() =>
              report.mutate(
                { messageId: reporting!, reason },
                {
                  onSuccess: () => {
                    toast.success(t("messages.reportSent"));
                    setReporting(null);
                    setReason("");
                  },
                  onError: (error) => toast.error(error.message),
                },
              )
            }
          >
            {t("messages.report")}
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
