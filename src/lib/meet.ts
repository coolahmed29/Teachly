/** Google Calendar Meet adapter and a deterministic fake for dev and tests. */
import { createHash } from "node:crypto";
import { google } from "googleapis";
import { getEnv } from "@/lib/env";

export type MeetingInput = {
  title: string;
  startsAt: Date;
  endsAt: Date;
  attendees: string[];
};

export type Meeting = { eventId: string; meetUrl: string };

export interface MeetAdapter {
  createMeeting: (input: MeetingInput) => Promise<Meeting>;
  updateMeeting: (eventId: string, input: MeetingInput) => Promise<Meeting>;
  cancelMeeting: (eventId: string) => Promise<void>;
}

function eventIdFor(input: MeetingInput) {
  return createHash("sha256").update(`${input.title}|${input.startsAt.toISOString()}|${input.endsAt.toISOString()}`).digest("hex").slice(0, 16);
}

export class FakeMeetAdapter implements MeetAdapter {
  async createMeeting(input: MeetingInput): Promise<Meeting> {
    const eventId = eventIdFor(input);
    return { eventId, meetUrl: `https://meet.fake.teachly/${eventId}` };
  }

  async updateMeeting(eventId: string, input: MeetingInput): Promise<Meeting> {
    return { eventId, meetUrl: `https://meet.fake.teachly/${eventIdFor(input)}` };
  }

  async cancelMeeting(eventId: string) {
    void eventId;
  }
}

export class GoogleCalendarMeetAdapter implements MeetAdapter {
  private calendar() {
    const env = getEnv();
    const credentials = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON) as { client_email?: string; private_key?: string };
    const auth = new google.auth.JWT({
      email: credentials.client_email,
      key: credentials.private_key,
      scopes: ["https://www.googleapis.com/auth/calendar"],
      subject: env.MEET_ORGANIZER_EMAIL,
    });
    return google.calendar({ version: "v3", auth });
  }

  private body(input: MeetingInput, requestId: string) {
    return {
      summary: input.title,
      start: { dateTime: input.startsAt.toISOString() },
      end: { dateTime: input.endsAt.toISOString() },
      attendees: input.attendees.map((email) => ({ email })),
      conferenceData: {
        createRequest: { requestId, conferenceSolutionKey: { type: "hangoutsMeet" } },
      },
    };
  }

  async createMeeting(input: MeetingInput): Promise<Meeting> {
    const created = await this.calendar().events.insert({
      calendarId: "primary",
      conferenceDataVersion: 1,
      requestBody: this.body(input, eventIdFor(input)),
    });
    return {
      eventId: created.data.id ?? eventIdFor(input),
      meetUrl: created.data.hangoutLink ?? created.data.conferenceData?.entryPoints?.[0]?.uri ?? "",
    };
  }

  async updateMeeting(eventId: string, input: MeetingInput): Promise<Meeting> {
    const updated = await this.calendar().events.patch({
      calendarId: "primary",
      eventId,
      conferenceDataVersion: 1,
      requestBody: this.body(input, eventId),
    });
    return { eventId, meetUrl: updated.data.hangoutLink ?? "" };
  }

  async cancelMeeting(eventId: string) {
    await this.calendar().events.delete({ calendarId: "primary", eventId });
  }
}

export function getMeetAdapter(): MeetAdapter {
  return getEnv().MEET_PROVIDER === "google" ? new GoogleCalendarMeetAdapter() : new FakeMeetAdapter();
}
