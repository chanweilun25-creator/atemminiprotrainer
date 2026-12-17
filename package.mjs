import { readFileSync as read, writeFileSync as write } from "node:fs";
let html = read("dist/index.html", "utf8");
const js = read("dist/" + html.match(/src="(.*?)"/)[1], "utf8");
const css = read("dist/" + html.match(/href="([^"]*?\.css)"/)[1], "utf8");
html = html
  .replace(/<script.*?<\/script>/, "")
  .replace(/<link rel="stylesheet".*?>/, () => "<style>" + css + "</style>")
  .replace(
    "</body>",
    () =>
      '<script type="module">' +
      js.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
write("Signal Lab - ATEM Mini Pro.html", html);
