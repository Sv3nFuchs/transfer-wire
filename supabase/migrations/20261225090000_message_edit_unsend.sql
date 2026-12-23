-- Senders can edit their own messages and unsend them. Only the text and these
-- two timestamps may change; the trigger enforces that whatever the client sends.
ALTER TABLE public.messages
  ADD COLUMN edited_at timestamptz,
  ADD COLUMN unsent_at timestamptz;

CREATE OR REPLACE FUNCTION public.messages_guard_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only the text of a message can change';
  END IF;
  IF OLD.unsent_at IS NOT NULL THEN
    RAISE EXCEPTION 'An unsent message cannot change';
  END IF;
  IF NEW.unsent_at IS NOT NULL THEN
    NEW.body := 'Message unsent';
    NEW.edited_at := OLD.edited_at;
  ELSIF NEW.body IS DISTINCT FROM OLD.body THEN
    NEW.edited_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER messages_guard_update
  BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.messages_guard_update();

CREATE POLICY "Senders edit their own messages" ON public.messages
  FOR UPDATE TO authenticated
  USING (sender_id = auth.uid() AND public.is_conversation_member(conversation_id))
  WITH CHECK (sender_id = auth.uid() AND public.is_conversation_member(conversation_id));
