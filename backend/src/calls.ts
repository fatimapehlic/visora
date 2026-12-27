import { Router } from "express";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const router = Router();

async function daily(path: string, body?: object) {
  return fetch(`https://api.daily.co/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

router.post("/:requestId/token", async (req, res) => {
  try {
    const idToken = req.headers.authorization?.replace("Bearer ", "");
    const user = idToken
      ? await getAuth().verifyIdToken(idToken).catch(() => null)
      : null;

    if (!user) {
      res.sendStatus(401);
      return;
    }

    const id = req.params.requestId;
    const snap = await getFirestore().doc(`assistanceRequests/${id}`).get();
    const data = snap.data();

    if (
      !data ||
      data.status !== "accepted" ||
      ![data.requesterId, data.volunteerId].includes(user.uid)
    ) {
      res.sendStatus(403);
      return;
    }

    const exp = Math.floor(Date.now() / 1000) + 3600;
    let room = await daily(`/rooms/${id}`);
    if (!room.ok) {
      room = await daily("/rooms", {
        name: id,
        privacy: "private",
        properties: { exp, max_participants: 2 },
      });
      if (!room.ok) room = await daily(`/rooms/${id}`); // drugi korisnik ju je već kreirao
    }

    if (!room.ok) {
      res.sendStatus(502);
      return;
    }

    const tokenRes = await daily("/meeting-tokens", {
      properties: { room_name: id, exp, user_id: user.uid },
    });

    if (!tokenRes.ok) {
      res.sendStatus(502);
      return;
    }

    const { url } = await room.json();
    const { token } = await tokenRes.json();
    res.json({ url, token });
  } catch (err) {
    console.error("Greška u /:requestId/token:", err);
    res.sendStatus(500);
  }
});

export default router;