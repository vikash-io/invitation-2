type Copy = [string, string];
type Venue = { name: Copy; address: Copy; map: string };
type Family = { role: Copy; names: string[] }[];
export type Invitation = {
  shortNames: [string, string];
  monogram: string;
  fullNames: [Copy, Copy];
  degrees: [string, string];
  start: string;
  city: Copy;
  ceremony: Venue;
  reception: Venue;
  families: [Family, Family];
  hosts: Copy;
  invitation: Copy;
  verse: Copy;
  citation: Copy;
};
