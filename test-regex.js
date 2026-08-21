const text = "SOME TEXT R2338375985AJI OTHER TEXT SF350744B673AJ1 MORE TEXT";
const regex = /(SF|R)([0-9OIlZSBGA]{10})(AJI|AJ1|NYK|NVK)/g;
let match;
while ((match = regex.exec(text)) !== null) {
  console.log(match[0]);
}
