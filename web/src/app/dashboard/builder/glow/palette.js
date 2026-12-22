export const look = {
  label: "Marigold glow",
  ink: "#351820",
  gold: "#ffda91",
  paper: "#fffae7",
  suit: "#fce4b5",
  silk: "#ac1e35",
  veil: "#dc3040",
  flowers: ["#ff762e", "#ed4c30", "#ffa434", "#b82032", "#ffd562", "#fff8dc"],
  sky: ["#ffdaa0", "#f4996a", "#78637a"],
  sea: ["#396269", "#977476"],
  night: "#29132d",
  light: "#ffe2c5",
  guest: ["#c4522d", "#fca044", "#ac233e", "#d79979", "#eacf92", "#90425d"],
};
export function paint(apply) {
  apply(look);
}
