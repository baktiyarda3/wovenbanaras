const fs = require('fs');
let content = fs.readFileSync('src/core/services/db.ts', 'utf8');
content = content.replace(
  /export async function getAnnouncementFromDB\(\): Promise<StoreAnnouncement \| null> \{[\s\S]*?return null;/,
  `export async function getAnnouncementFromDB(): Promise<StoreAnnouncement> {
  try {
    const docRef = doc(firestore, "announcements", "main_announcement");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as StoreAnnouncement;
    }
    return { id: "main_announcement", text: "", isActive: false };`
);
fs.writeFileSync('src/core/services/db.ts', content);
