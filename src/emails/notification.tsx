/** Short teacher notification with one link. */
import { Button, Text } from "@react-email/components";
import { EmailLayout } from "@/emails/layout";

export function NotificationEmail({ name, url, title, body }: { name: string; url: string; title?: string; body?: string }) {
  return (
    <EmailLayout preview={title ?? "A Teachly update"}>
      <Text style={{ color: "hsl(175 44% 9%)", fontSize: "16px" }}>Hello {name},</Text>
      <Text style={{ color: "hsl(175 44% 9%)", fontSize: "15px" }}>{body}</Text>
      <Button href={url} style={{ backgroundColor: "hsl(175 44% 11%)", color: "hsl(40 33% 98%)", borderRadius: "4px", padding: "12px 20px" }}>
        Open Teachly
      </Button>
    </EmailLayout>
  );
}
