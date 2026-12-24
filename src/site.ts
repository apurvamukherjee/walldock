const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "Walldock",
  by: "Apurva",
  description: "Wallpapers for MacBook and mobile, picked by Apurva. Free to download at full resolution.",
  url: host ? `https://${host}` : "http://localhost:3000",
};
