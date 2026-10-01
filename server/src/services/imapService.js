import Imap from "imap";

export function checkReplies() {
  return new Promise((resolve, reject) => {
    if (!process.env.GMAIL_EMAIL || !process.env.GMAIL_APP_PASSWORD) {
      return reject(new Error("Configure Gmail credentials first."));
    }

    const imap = new Imap({
      user: process.env.GMAIL_EMAIL,
      password: process.env.GMAIL_APP_PASSWORD,
      host: "imap.gmail.com",
      port: 993,
      tls: true
    });

    imap.once("ready", () => {
      imap.openBox("INBOX", true, (err) => {
        if (err) return reject(err);

        const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        imap.search([["SINCE", since]], (searchErr, results) => {
          if (searchErr) return reject(searchErr);

          if (!results?.length) {
            imap.end();
            return resolve([]);
          }

          const f = imap.fetch(results.slice(-100), { bodies: "HEADER.FIELDS (FROM SUBJECT DATE MESSAGE-ID)" });
          const senders = [];

          f.on("message", msg => {
            msg.on("body", stream => {
              let buffer = "";
              stream.on("data", chunk => buffer += chunk.toString("utf8"));
              stream.once("end", () => {
                const from = buffer.match(/From:\s*(?:.*<)?([^<>\s]+@[^<>\s]+)>?/i);
                if (from?.[1]) senders.push(from[1].toLowerCase());
              });
            });
          });

          f.once("error", reject);
          f.once("end", () => {
            imap.end();
            resolve([...new Set(senders)]);
          });
        });
      });
    });

    imap.once("error", reject);
    imap.connect();
  });
}
