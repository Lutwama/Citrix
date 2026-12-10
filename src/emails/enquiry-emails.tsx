import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";

const brand = { blue: "#004E9B", cyan: "#0091B9", ice: "#BAE4F0", mist: "#EEF8FB", ink: "#0B2540", muted: "#4A6075" };

const body = { backgroundColor: brand.mist, fontFamily: "Helvetica, Arial, sans-serif", padding: "24px 0" };
const card = { backgroundColor: "#ffffff", borderRadius: 12, padding: "32px", maxWidth: 560, margin: "0 auto" };
const label = {
  color: brand.muted,
  fontSize: 12,
  textTransform: "uppercase" as const,
  letterSpacing: "0.08em",
  margin: "16px 0 4px",
};
const value = { color: brand.ink, fontSize: 15, margin: 0, whiteSpace: "pre-wrap" as const };
const button = { backgroundColor: brand.blue, color: "#fff", borderRadius: 999, padding: "12px 24px", fontWeight: 700 };

function Header() {
  return (
    <Section style={{ borderBottom: `3px solid ${brand.cyan}`, paddingBottom: 16, marginBottom: 8 }}>
      <Text style={{ margin: 0, fontSize: 20, fontWeight: 700, color: brand.blue, letterSpacing: "0.02em" }}>
        CITRIX <span style={{ color: brand.cyan }}>SOLUTIONS LTD</span>
      </Text>
      <Text style={{ margin: 0, fontSize: 12, fontStyle: "italic", color: brand.blue }}>
        Integrated Solutions for Modern Brand Growth
      </Text>
    </Section>
  );
}

function Rows({ rows }: { rows: [string, string | undefined | null][] }) {
  return (
    <>
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k}>
            <Text style={label}>{k}</Text>
            <Text style={value}>{v}</Text>
          </div>
        ))}
    </>
  );
}

/** New-enquiry alert for the Citrix team. */
export function EnquiryAlert({
  reference,
  service,
  rows,
  details,
  description,
  attachments,
  dashboardUrl,
}: {
  reference: string;
  service: string;
  rows: [string, string | undefined | null][];
  details: { label: string; value: string }[];
  description: string;
  attachments: number;
  dashboardUrl: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>
        New {service} enquiry {reference}
      </Preview>
      <Body style={body}>
        <Container style={card}>
          <Header />
          <Heading as="h2" style={{ color: brand.blue, fontSize: 22, margin: "16px 0 4px" }}>
            New enquiry {reference}
          </Heading>
          <Text style={{ ...value, color: brand.muted }}>{service}</Text>
          <Rows rows={rows} />
          <Rows rows={details.map((d) => [d.label, d.value])} />
          <Text style={label}>Project description</Text>
          <Text style={{ ...value, backgroundColor: brand.mist, padding: 16, borderRadius: 8 }}>{description}</Text>
          {attachments > 0 && (
            <Text style={{ ...value, marginTop: 16 }}>
              {attachments} attachment{attachments === 1 ? "" : "s"} — open the enquiry in the dashboard to view.
            </Text>
          )}
          <Hr style={{ borderColor: brand.ice, margin: "24px 0" }} />
          <Button href={dashboardUrl} style={button}>
            Open in dashboard
          </Button>
        </Container>
      </Body>
    </Html>
  );
}

/** Confirmation for the customer (only sent once a sending domain is verified). */
export function EnquiryConfirmation({
  name,
  reference,
  service,
  phone,
}: {
  name: string;
  reference: string;
  service: string;
  phone: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>{`We've received your enquiry ${reference}`}</Preview>
      <Body style={body}>
        <Container style={card}>
          <Header />
          <Heading as="h2" style={{ color: brand.blue, fontSize: 22, margin: "16px 0 8px" }}>
            Thank you, {name.split(" ")[0]}
          </Heading>
          <Text style={value}>
            We&apos;ve received your {service} enquiry. Your reference is <b>{reference}</b>. Please quote it when you
            contact us.
          </Text>
          <Text style={{ ...value, marginTop: 12 }}>
            Our team will review your request and get back to you within one business day. For anything urgent, call or
            WhatsApp us on {phone}.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

/** Tells the customer a quotation is ready (the PDF is attached). */
export function QuotationNotice({
  name,
  number,
  total,
  validUntil,
  phone,
}: {
  name: string;
  number: string;
  total: string;
  validUntil: string;
  phone: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>Your quotation {number} from Citrix Solutions</Preview>
      <Body style={body}>
        <Container style={card}>
          <Header />
          <Heading as="h2" style={{ color: brand.blue, fontSize: 22, margin: "16px 0 8px" }}>
            Your quotation {number}
          </Heading>
          <Text style={value}>Dear {name.split(" ")[0]},</Text>
          <Text style={{ ...value, marginTop: 12 }}>
            Please find your quotation attached. Total: <b>{total}</b>, valid until {validUntil}.
          </Text>
          <Text style={{ ...value, marginTop: 12 }}>
            To accept it or ask a question, reply to this email or call or WhatsApp us on {phone}.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function BackupNotice({
  date,
  counts,
  files,
  dashboardUrl,
  note,
}: {
  date: string;
  counts: [string, number][];
  files: string[];
  dashboardUrl: string;
  note?: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>{`Monthly backup of the enquiry database, ${date}`}</Preview>
      <Body style={body}>
        <Container style={card}>
          <Header />
          <Heading as="h2" style={{ color: brand.ink, fontSize: 20 }}>
            Monthly database backup
          </Heading>
          <Text style={value}>
            {`This is the automatic backup of your enquiries, customers and quotations, made on ${date}. Keep this email: it is your copy if anything ever happens to the database.`}
          </Text>
          <Rows rows={counts.map(([k, n]) => [k, String(n)])} />
          <Text style={label}>Attached</Text>
          <Text style={value}>{files.length ? files.join("\n") : "No files attached (see below)."}</Text>
          {note && <Text style={{ ...value, color: brand.muted, marginTop: 16 }}>{note}</Text>}
          <Text style={{ ...value, color: brand.muted, marginTop: 16 }}>
            The CSV files open in Excel or Google Sheets. The JSON file holds everything needed to restore the database.
            Customer attachments stay in Supabase Storage; the backup lists their names.
          </Text>
          <Hr />
          <Button href={dashboardUrl} style={button}>
            Open the dashboard
          </Button>
        </Container>
      </Body>
    </Html>
  );
}

/** Short notice for the team, e.g. a customer asking for a portal password reset. */
export function TeamNotice({
  heading,
  text,
  rows,
  buttonLabel,
  buttonUrl,
}: {
  heading: string;
  text: string;
  rows: [string, string | undefined | null][];
  buttonLabel: string;
  buttonUrl: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>{heading}</Preview>
      <Body style={body}>
        <Container style={card}>
          <Header />
          <Heading as="h2" style={{ color: brand.ink, fontSize: 20 }}>
            {heading}
          </Heading>
          <Text style={value}>{text}</Text>
          <Rows rows={rows} />
          <Hr />
          <Button href={buttonUrl} style={button}>
            {buttonLabel}
          </Button>
        </Container>
      </Body>
    </Html>
  );
}
