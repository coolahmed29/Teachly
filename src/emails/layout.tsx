/** Shared email shell: logo wordmark, ink header, and footer. */
import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export function EmailLayout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "hsl(40 33% 97%)", fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, sans-serif", margin: 0 }}>
        <Container style={{ backgroundColor: "white", margin: "24px auto", padding: "32px", maxWidth: "560px" }}>
          <Text style={{ color: "hsl(175 44% 11%)", fontSize: "20px", fontWeight: 700, margin: "0 0 24px" }}>
            Teachly
          </Text>
          {children}
          <Hr style={{ borderColor: "hsl(174 16% 86%)", margin: "32px 0 16px" }} />
          <Section>
            <Text style={{ color: "hsl(175 12% 38%)", fontSize: "12px" }}>
              Teachly · live lessons with vetted teachers
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
