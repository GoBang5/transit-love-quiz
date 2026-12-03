globalThis.TransitPoster = (() => {
  "use strict";

  const serif = '"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';
  const sans = '-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
  const ink = "#23282e", muted = "#58636e", accent = "#485563", rule = "#d9dee3";

  function wrap(ctx, text, width) {
    const lines = [];
    let line = "";
    for (const ch of text) {
      if (line && ctx.measureText(line + ch).width > width) {
        lines.push(line.trimEnd());
        line = "";
      }
      line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }

  async function create(result) {
    if (document.fonts) await document.fonts.ready;
    const canvas = document.createElement("canvas");
    canvas.width = 840;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("此浏览器无法生成结果图片。");

    const left = 74, right = 766, width = right - left;
    const findRole = match => TransitContent.roles.find(role => role.id === match.role_id);
    const [main, ...others] = result.matches;
    const role = main && findRole(main);
    const limited = result.status === "nearest_scene";
    let label = "本次作答";
    let title = "暂未匹配到人物";
    let subtitle = "";
    let paragraphs = [];
    if (role) {
      label = limited ? "本次最接近的人物" : "与你相近的节目人物";
      if (main.is_tied) label += " · 同样相近";
      title = role.name;
      subtitle = limited ? "相近之处有限" : role.title;
      paragraphs = [result.dimensions[main.best_anchor_dim].feedback, role.anchors[main.best_anchor_dim].behavior];
    } else if (result.status === "incomplete_core") {
      const missing = Object.entries(result.dimensions).reduce((n, [key, dim]) => n + (key === "S" ? 0 : 3 - dim.valid_count), 0);
      title = "等待补答";
      subtitle = "还差 " + missing + " 道人物匹配题";
      paragraphs = ["在结果页补答之前跳过的题目，就能看到与你相近的人物。"];
    }
    ctx.font = "27px " + sans;
    const body = paragraphs.map(text => wrap(ctx, text, width));
    const otherNames = others.map(match => findRole(match).name + (match.is_tied ? "（同样相近）" : ""));
    ctx.font = "23px " + sans;
    const also = otherNames.length ? wrap(ctx, "其他相近片段 · " + otherNames.join("、"), width) : [];

    const bodyTop = 350, lineHeight = 43, paragraphGap = 14;
    const endOfBody = bodyTop + body.reduce((total, lines) => total + lines.length * lineHeight + paragraphGap, 0);
    const footerY = endOfBody + also.length * 35 + 15;
    canvas.height = footerY + 94;
    ctx.fillStyle = "#f8f9fa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = rule;
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);
    ctx.fillStyle = accent;
    ctx.fillRect(30, 30, canvas.width - 60, 8);

    function write(text, x, y, font, color = ink, align = "left") {
      ctx.font = font;
      ctx.textAlign = align;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
    function divider(y) {
      ctx.fillStyle = rule;
      ctx.fillRect(left, y, width, 1.5);
    }
    write("小屋来信", left, 103, "bold 39px " + serif);
    write("换乘恋爱 · 单人版", right, 101, "23px " + sans, muted, "right");
    divider(131);
    write(label, left, 183, "25px " + sans, accent);
    write(title, left, 250, "bold 61px " + serif);
    write(subtitle, left, 300, "bold 31px " + serif, accent);
    let y = bodyTop;
    for (const lines of body) {
      for (const text of lines) {
        write(text, left, y, "27px " + sans);
        y += lineHeight;
      }
      y += paragraphGap;
    }
    for (const text of also) {
      write(text, left, y, "23px " + sans, muted);
      y += 35;
    }
    divider(footerY);
    write("仅供节目情境娱乐", left, footerY + 40, "21px " + sans, muted);
    write("v" + result.version, right, footerY + 40, "22px Georgia,serif", muted, "right");
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("浏览器未能导出这张图片，请再试一次。"));
    }, "image/png"));
  }

  return { create };
})();
