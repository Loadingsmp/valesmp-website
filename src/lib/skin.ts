export const STEVE = "31f477eb1a7beee631c2ca64d06f8f68fa93a3386d04452ab27f43acdf1b60cb";

export const skinUrl = (id: string, again = 0) => `/api/skin?id=${id}${again ? `&again=${again}` : ""}`;
