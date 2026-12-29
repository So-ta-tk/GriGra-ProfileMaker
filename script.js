const canvas = document.getElementById("profileCanvas");
const ctx = canvas.getContext("2d");


// 24x24 の viewBox 基準の X ロゴパス
const xLogoPath = new Path2D(
  'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'
);

function drawXLogo(ctx, x, y, size, color = '#000000') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;
  ctx.fill(xLogoPath);
  ctx.restore();
}

// 左上 (20, 20) に 48x48px で描画
drawXLogo(ctx, 20, 20, 48, '#000000');

function drawLine(ctx, begin, end, stroke = "black", width = 1, alpha = 0.5) {
    ctx.save(); // 描画設定を一時保存
    ctx.globalAlpha = alpha;
    if (stroke) ctx.strokeStyle = stroke;
    if (width) ctx.lineWidth = width;

    ctx.beginPath();
    ctx.moveTo(...begin);
    ctx.lineTo(...end);
    ctx.stroke();

    ctx.restore(); // 元の描画設定に戻す
}

function countChars(str) {
    let count = 0;
    for (let i = 0; i < str.length; i++) {
        const charCode = str.charCodeAt(i);
        if (charCode >= 0 && charCode <= 255) {
            count += 1; // 半角文字の場合は1文字としてカウント
        } else {
            count += 2; // 全角文字の場合は2文字としてカウント
        }
    }
    return count;
}

function lightenColor(color, amount = 0.4) {
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);

    const newR = Math.round(r + (255 - r) * amount);
    const newG = Math.round(g + (255 - g) * amount);
    const newB = Math.round(b + (255 - b) * amount);

    return `#${[newR, newG, newB]
        .map(v => v.toString(16).padStart(2, "0"))
        .join("")}`;
}

const fontSelect = document.getElementById("fontSelect");

let drawingId = 0;

async function drawProfileWithFont() {
    const currentId = ++drawingId;
    const selectedFont = document.getElementById("fontSelect").value;

    try {
        await document.fonts.load(`30px "${selectedFont}"`);
    } catch (error) {
        console.error("フォントの読み込みに失敗しました:", error);
    }

    // 待っている間に別のフォントが選ばれたら、古い描画はしない
    if (currentId !== drawingId) return;

    drawProfile();
}

function wrapText(str, max = 18) {
    return str
        .split("\n")
        .map(line => {
            const chars = [...line];
            const parts = [];
            for (let i = 0; i < chars.length; i += max) {
                parts.push(chars.slice(i, i + max).join(""));
            }
            return parts.length ? parts.join("\n") : "";
        })
        .join("\n");
}

function wrapTextByWidth(ctx, str, maxWidth) {
    if (!str) return [];
    const lines = [];
    for (const rawLine of str.split("\n")) {
        if (rawLine === "") {
            lines.push("");
            continue;
        }
        let current = "";
        for (const ch of rawLine) {
            const next = current + ch;
            if (current !== "" && ctx.measureText(next).width > maxWidth) {
                lines.push(current);
                current = ch;
            } else {
                current = next;
            }
        }
        if (current !== "") lines.push(current);
    }
    return lines;
}

function drawCard(ctx, x, y, w, h, radius, strokeColor) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.stroke();
}

function drawPillTitle(ctx, text, centerX, topY, width, height, bgColor, fontSize) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(centerX - width / 2, topY, width, height, 10);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const lines = String(text).split("\n");
    const lineHeight = fontSize * 1.25;
    const startY = topY + height / 2 + 1 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, index) => {
        ctx.fillText(line.trim(), centerX, startY + index * lineHeight);
    });

    ctx.restore();
}

function drawFittedText(ctx, text, x, y, maxWidth, baseFontSize, fontFamily, bold = false, align = "left") {
    let size = baseFontSize;
    const prefix = bold ? "bold " : "";
    ctx.font = `${prefix}${size}px "${fontFamily}", sans-serif`;
    while (size > 18 && ctx.measureText(text).width > maxWidth) {
        size -= 2;
        ctx.font = `${prefix}${size}px "${fontFamily}", sans-serif`;
    }
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
}

function drawProfileHeaderNameAndAvatar(ctx, nameVal, selectedFont, subColor, textColor) {
    if (profileAvatar) {
        const cx = 120;
        const cy = 114;
        const radius = 50;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        // 画像の中央を正方形にトリミングして円内に描画
        const imgW = profileAvatar.naturalWidth || profileAvatar.width;
        const imgH = profileAvatar.naturalHeight || profileAvatar.height;
        const side = Math.min(imgW, imgH);
        const sx = (imgW - side) / 2;
        const sy = (imgH - side) / 2;
        ctx.drawImage(profileAvatar, sx, sy, side, side, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();

        // 枠線
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = subColor;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        // 名前（アイコンの右横）
        ctx.fillStyle = textColor;
        const nameX = 188;
        const nameY = 144;
        if (nameVal !== "") {
            const nameWidth = drawFittedText(ctx, nameVal, nameX, nameY, 325, 68, selectedFont, true, "left");
            const lineEnd = Math.min(nameX + nameWidth + 10, 515);
            drawLine(ctx, [nameX, nameY + 6], [lineEnd, nameY + 6], subColor, 5, 0.5);
        }
    } else {
        ctx.fillStyle = textColor;
        const namePosition = { x: 80, y: 160, fontSize: 75 };
        ctx.font = `bold ${namePosition.fontSize}px "${selectedFont}"`;
        ctx.textAlign = "left";
        ctx.fillText(nameVal, namePosition.x, namePosition.y);

        if (nameVal !== "") {
            const namelen = countChars(nameVal);
            drawLine(
                ctx,
                [namePosition.x + 2, namePosition.y + 5],
                [namePosition.x + 5 + namelen * namePosition.fontSize / 2, namePosition.y + 5],
                subColor,
                5,
                0.5
            );
        }
    }
}

function drawMark(ctx, mark, centerX, y, textWidth, fontSize, textColor, gap) {
    ctx.save();
    ctx.strokeStyle = mark === "✕" ? "#c65b65" : textColor;
    ctx.lineWidth = mark === "✕" ? 3.5 : 3;
    ctx.globalAlpha = mark === "✕" ? 0.65 : 0.6;

    const rx = textWidth / 2 + gap / 2;
    const ry = fontSize * 0.72;

    if (mark === "〇") {
        ctx.beginPath();
        ctx.ellipse(centerX, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
    } else if (mark === "◎") {
        ctx.beginPath();
        ctx.ellipse(centerX, y, rx + 2, ry + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(centerX, y, Math.max(rx - 5, 6), Math.max(ry - 5, 5), 0, 0, Math.PI * 2);
        ctx.stroke();
    } else if (mark === "✕") {
        const halfW = Math.max(textWidth / 2 + 4, fontSize * 0.55);
        const halfH = fontSize * 0.48;
        ctx.beginPath();
        ctx.moveTo(centerX - halfW, y - halfH);
        ctx.lineTo(centerX + halfW, y + halfH);
        ctx.moveTo(centerX + halfW, y - halfH);
        ctx.lineTo(centerX - halfW, y + halfH);
        ctx.stroke();
    } else if (mark === "△") {
        const r = fontSize * 0.74;
        ctx.beginPath();
        ctx.moveTo(centerX, y - r);
        ctx.lineTo(centerX - r * 0.95, y + r * 0.68);
        ctx.lineTo(centerX + r * 0.95, y + r * 0.68);
        ctx.closePath();
        ctx.stroke();
    }

    ctx.restore();
}

// =========================ボタンを押したときに画像を生成==================
function drawProfile_devide_two() {
    function getValue(id) {
        return document.getElementById(id).value || "";
    }

    // 画像サイズを固定
    canvas.width = 900;
    canvas.height = 1200;

    const selectedFont = document.getElementById("fontSelect").value;
    const mainColor = document.getElementById("bgColor").value;
    const subColor = lightenColor(mainColor, 0.3);
    const textColor = document.getElementById("textColor").value;

    // 背景
    ctx.fillStyle = lightenColor(mainColor, 0.9);
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // カード枠
    drawCard(ctx, 40, 40, 820, 370, 25, subColor);   // 基本プロフィール
    drawCard(ctx, 40, 420, 405, 736, 24, subColor);  // 部位・プレイ・連絡手段（縦並び）
    drawCard(ctx, 460, 420, 400, 736, 24, subColor); // 自己紹介 / フリースペース

    // ==================== 1. 基本プロフィール（元のレイアウト） ====================
    drawProfileHeaderNameAndAvatar(ctx, getValue("name"), selectedFont, subColor, textColor);

    // 年齢
    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("年齢", 80, 230);

    ctx.font = `50px "${selectedFont}", ${selectedFont}`;
    ctx.fillStyle = textColor;
    const age = getValue("age");
    ctx.fillText(age, 90, 280);

    const agelen = countChars(age);
    if (agelen > 0) {
        drawLine(ctx, [80, 285], [95 + agelen * 25, 285], subColor, 5, 0.5);
    } else {
        drawLine(ctx, [80, 285], [95 + 4 * 25, 285], subColor, 5, 0.5);
    }

    // 活動エリア
    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("活動エリア", 80, 340);

    ctx.font = `36px "${selectedFont}", sans-serif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("area"), 80, 390);

    const arealen = countChars(getValue("area"));
    if (arealen > 0) {
        drawLine(ctx, [75, 395], [90 + arealen * 18, 395], subColor, 5, 0.5);
    } else {
        drawLine(ctx, [75, 395], [85 + 10 * 18, 395], subColor, 5, 0.5);
    }

    // ぐり：ぐらの比率
    ctx.textAlign = "center";
    const ggPosition = { x: 650, y: 115, gap: 80, fontSize: 80 };
    ctx.font = "30px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("ぐり  ：  ぐら", ggPosition.x, ggPosition.y);

    ctx.font = `${ggPosition.fontSize - 10}px "${selectedFont}", sans-serif`;
    ctx.fillText(":", ggPosition.x, ggPosition.y + 75);

    ctx.textAlign = "right";
    ctx.font = `${ggPosition.fontSize}px "${selectedFont}", sans-serif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("guri") || "0", ggPosition.x - 35, ggPosition.y + ggPosition.gap);
    drawLine(
        ctx,
        [ggPosition.x - (ggPosition.fontSize - 5) * 1.5 - 5, 200],
        [ggPosition.x - (ggPosition.fontSize - 10) / 2, 200],
        subColor,
        5,
        0.5
    );

    ctx.textAlign = "left";
    ctx.fillText(getValue("gura") || "0", ggPosition.x + 35, ggPosition.y + ggPosition.gap);
    drawLine(
        ctx,
        [ggPosition.x + (ggPosition.fontSize - 5) * 1.5 + 5, 200],
        [ggPosition.x + (ggPosition.fontSize - 10) / 2, 200],
        subColor,
        5,
        0.5
    );

    // 性別
    ctx.textAlign = "center";
    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("性別", 300, 230);

    ctx.font = `50px "${selectedFont}", sans-serif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("gender"), 350, 280);

    const genderlen = countChars(getValue("gender"));
    if (genderlen > 0) {
        drawLine(ctx, [350 - genderlen * 25 / 2, 285], [350 + genderlen * 25 / 2, 285], subColor, 5, 0.5);
    } else {
        drawLine(ctx, [350 - 2 * 25 / 2, 285], [350 + 4 * 25 / 2, 285], subColor, 5, 0.5);
    }

    // 募集相手
    const recruitPosition = {
        x: 550,
        y: 300,
        fontSize: 40,
        gap: 35,
        itemGap: 15,
        rowGap: 70
    };

    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("募集相手", recruitPosition.x, recruitPosition.y - 40);

    const recruitRows = [
        ["紳士", "淑女"],
        ["両方", "募集なし"]
    ];

    ctx.font = `${recruitPosition.fontSize}px sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    const recruitSelect = document.getElementById("recruit");
    const selectedRecruit = Array.from(recruitSelect.selectedOptions)
        .map(option => option.textContent);

    recruitRows.forEach((row, rowIndex) => {
        let x = recruitPosition.x;
        const y = recruitPosition.y + rowIndex * recruitPosition.rowGap;

        row.forEach(option => {
            const textWidth = ctx.measureText(option).width;

            ctx.fillStyle = mainColor;
            ctx.fillText(option, x, y);

            ctx.globalAlpha = 0.5;
            if (selectedRecruit.includes(option)) {
                ctx.beginPath();
                ctx.ellipse(
                    x + textWidth / 2,
                    y,
                    textWidth / 2 + recruitPosition.gap / 2,
                    recruitPosition.fontSize * 0.8,
                    0,
                    0,
                    Math.PI * 2
                );
                ctx.strokeStyle = textColor;
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            ctx.globalAlpha = 1;

            x += textWidth + recruitPosition.itemGap + recruitPosition.gap;
        });
    });

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    // ==================== 2. 左列：部位・プレイ・連絡手段（縦並び） ====================
    const leftCenterX = 242.5;
    drawPillTitle(ctx, "部位のOK・NG", leftCenterX, 432, 300, 36, mainColor, 23);

    // 部位
    const partsRows = [
        ["頭", "耳", "首"],
        ["腕", "脇", "脇腹"],
        ["胸", "お腹", "背中"],
        ["お尻", "太もも", "足裏"],
        ["デリケートゾーン"]
    ];
    const partsPos = { centerX: leftCenterX, y: 496, fontSize: 24, gap: 22, itemGap: 12, rowGap: 38 };

    const selectedLikeParts = Array.from(document.querySelectorAll('input[name="like_parts"]:checked'))
        .map(input => input.nextElementSibling.textContent);
    const selectedDislikeParts = Array.from(document.querySelectorAll('input[name="dislike_parts"]:checked'))
        .map(input => input.nextElementSibling.textContent);

    ctx.font = `${partsPos.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    partsRows.forEach((row, rowIndex) => {
        const y = partsPos.y + rowIndex * partsPos.rowGap;
        const widths = row.map(opt => ctx.measureText(opt).width);
        const totalWidth = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * (partsPos.itemGap + partsPos.gap);
        let x = partsPos.centerX - totalWidth / 2;

        row.forEach((option, i) => {
            const w = widths[i];
            const cx = x + w / 2;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = mainColor;
            ctx.fillText(option, cx, y);
            if (selectedLikeParts.includes(option)) {
                drawMark(ctx, "〇", cx, y, w, partsPos.fontSize, textColor, partsPos.gap);
            }
            if (selectedDislikeParts.includes(option)) {
                drawMark(ctx, "✕", cx, y, w, partsPos.fontSize, textColor, partsPos.gap);
            }
            x += w + partsPos.itemGap + partsPos.gap;
        });
    });



    // 区切り線（部位とプレイの間）


    // プレイ・シチュエーション
    drawPillTitle(ctx, "プレイのOK・NG", leftCenterX, 688, 300, 36, mainColor, 23);

    const situRows = [
        ["ハードプレイ", "ソフトプレイ"],
        ["フェザータッチ", "目隠し"],
        ["ローション・オイル"],
        ["パウダー", "ブラシ"],
        ["脱衣", "罰ゲーム", "言葉責め"],
        ["仕返し", "人力拘束"],
        ["精神拘束", "拘束具"]
    ];
    const situPos = { centerX: leftCenterX, y: 752, fontSize: 22, gap: 20, itemGap: 12, rowGap: 35 };

    const selectedLikeSitu = Array.from(document.querySelectorAll('input[name="like_situation"]:checked'))
        .map(input => input.nextElementSibling.textContent);
    const selectedDislikeSitu = Array.from(document.querySelectorAll('input[name="dislike_situation"]:checked'))
        .map(input => input.nextElementSibling.textContent);

    ctx.font = `${situPos.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    situRows.forEach((row, rowIndex) => {
        const y = situPos.y + rowIndex * situPos.rowGap;
        const widths = row.map(opt => ctx.measureText(opt).width);
        const totalWidth = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * (situPos.itemGap + situPos.gap);
        let x = situPos.centerX - totalWidth / 2;

        row.forEach((option, i) => {
            const w = widths[i];
            const cx = x + w / 2;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = mainColor;
            ctx.fillText(option, cx, y);
            if (selectedLikeSitu.includes(option)) {
                drawMark(ctx, "〇", cx, y, w, situPos.fontSize, textColor, situPos.gap);
            }
            if (selectedDislikeSitu.includes(option)) {
                drawMark(ctx, "✕", cx, y, w, situPos.fontSize, textColor, situPos.gap);
            }
            x += w + situPos.itemGap + situPos.gap;
        });
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // 連絡・その他（左列下部）

    drawPillTitle(ctx, "連絡・その他", leftCenterX, 1002, 300, 36, mainColor, 23);

    const contactPos = { centerX: leftCenterX, y: 1068, fontSize: 25, rowGap: 44, itemGap: 24, gap: 18 };
    const contactRows = [
        ["LINE", "DM", "インスタ"],
        ["イメプ", "その他", "会う"]
    ];
    const contactIds = {
        "DM": "dm",
        "インスタ": "insta",
        "LINE": "line",
        "イメプ": "imagePlay",
        "その他": "other",
        "会う": "meeting"
    };

    ctx.font = `${contactPos.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    contactRows.forEach((row, rowIndex) => {
        const y = contactPos.y + rowIndex * contactPos.rowGap;
        const widths = row.map(opt => ctx.measureText(opt).width);
        const totalWidth = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * (contactPos.itemGap + contactPos.gap);
        let x = contactPos.centerX - totalWidth / 2;

        row.forEach((option, i) => {
            const w = widths[i];
            const cx = x + w / 2;
            const value = document.getElementById(contactIds[option]).value;

            let mark = "";
            if (value === "OK") mark = "〇";
            else if (value === "NG") mark = "✕";
            else if (value === "仲良くなってから") mark = "△";
            else if (value === "歓迎") mark = "◎";

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = mainColor;
            ctx.fillText(option, cx, y);

            if (mark !== "") {
                drawMark(ctx, mark, cx, y, w, contactPos.fontSize, textColor, contactPos.gap);
            }

            x += w + contactPos.itemGap + contactPos.gap;
        });
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // ==================== 3. 右列：自己紹介 / フリースペース ====================
    const rightCenterX = 660;
    drawPillTitle(ctx, "自己紹介・その他趣味\n/ フリースペース", rightCenterX, 432, 340, 68, mainColor, 22);

    const selfIntroText = getValue("introduction");
    let introLineHeight = 36;
    ctx.font = `26px "${selectedFont}", sans-serif`;
    let introLines = wrapTextByWidth(ctx, selfIntroText, 348);
    if (introLines.length > 16) {
        introLineHeight = 28;
        ctx.font = `21px "${selectedFont}", sans-serif`;
        introLines = wrapTextByWidth(ctx, selfIntroText, 348).slice(0, 21);
    }
    ctx.fillStyle = textColor;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    introLines.forEach((line, index) => {
        ctx.fillText(line, 486, 516 + index * introLineHeight);
    });

    // フッター
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#0b0b0b4c";
    ctx.textAlign = "center";
    ctx.font = "20px sans-serif";
    ctx.fillText("製作： そーた @sugoku_pidahan", 450, 1184);
    ctx.textAlign = "left";
}
function drawProfile_default(){

  // 入力値を取得する関数
  function getValue(id) {
    return document.getElementById(id).value || "";
  }

  // selectの選択肢について、画面上の表示文字を取得
  function getSelectedText(id) {
    const select = document.getElementById(id);
    return Array.from(select.selectedOptions)
      .map(option => option.textContent)
      .join("、") || "";
  }

  // チェックボックスで選択された項目を取得
  function getChecked(name) {
    return Array.from(
      document.querySelectorAll(`input[name="${name}"]:checked`)
    ).map(input => {
      return input.nextElementSibling.textContent;
    }).join("、") || "";
  }

  // 通常のselectから表示文字を取得
  function getSelectText(id) {
    const select = document.getElementById(id);
    return select.options[select.selectedIndex].textContent;
  }

  //------------ここから画面の話-------------------///

    // 画像サイズを固定
    canvas.width = 900;
    canvas.height = 1200;

    const selectedFont = document.getElementById("fontSelect").value;


    // 色
    const bgColor =document.getElementById("bgColor").value;
    const textColorInput = document.getElementById("textColor").value;

    const mainColor = bgColor;
    const subColor  = lightenColor(mainColor,0.3);
    const textColor = textColorInput;

    //----------------------プロフエリア-------------------//
    ctx.fillStyle = lightenColor(mainColor,0.9);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    //--------エリア分け-----------------------------------------
    // プロフィールエリア----------
    ctx.fillStyle = `#ffffff`;
    ctx.beginPath();
    ctx.roundRect(40, 40, 820, 370,25);
    ctx.fill();
    
    ctx.strokeStyle = subColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 40, 820, 370,25);
    ctx.stroke();

    //嗜好エリア------------------
    ctx.fillStyle = `#ffffff`;
    ctx.beginPath();
    ctx.roundRect(40, 420, 820, 550,25);
    ctx.fill();

    ctx.strokeStyle = subColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 420, 820,550,25);
    ctx.stroke();
    drawLine(ctx,[450,500],[450,875],subColor,2,1);

        //----タイトル-----------------------
    ptPosition={x:245,y:480,fontSize:35,gapud:5,gaprl:40};
    stPosition={x:695-35,y:ptPosition.y,fontSize:35,gapud:ptPosition.gapud,gaprl:ptPosition.gaprl-5};
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.roundRect(
        ptPosition.x-4*ptPosition.fontSize-ptPosition.gaprl,
        ptPosition.y-ptPosition.fontSize-ptPosition.gapud ,
        8*ptPosition.fontSize+2*ptPosition.gaprl,
        ptPosition.fontSize*1.2+ptPosition.gapud*2, 10);
    ctx.fill();

    ctx.beginPath();
        ctx.roundRect(
        stPosition.x-4*stPosition.fontSize-stPosition.gaprl,
        stPosition.y-stPosition.fontSize-stPosition.gapud ,
        8*stPosition.fontSize+2*stPosition.gaprl,
        stPosition.fontSize*1.2+stPosition.gapud*2, 10);
    ctx.fill();


    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `${ptPosition.fontSize}px sans-serif`;
    ctx.fillText("部位のOK・NG",ptPosition.x,ptPosition.y);

    ctx.font =`${stPosition.fontSize}px sans-serif`;
    ctx.fillText("プレイのOK・NG",stPosition.x,stPosition.y);

    



    ctx.textAlign = "left"
    //自己紹介エリア-------------------
    ctx.fillStyle = `#ffffff`;
    ctx.beginPath();
    ctx.roundRect(40, 980, 820, 190,25);
    ctx.fill();

    ctx.strokeStyle = subColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 980, 820,190,25);
    ctx.stroke();

    introPosition={x:60,y:1000,fontSize:35,gapud:ptPosition.gapud,gaprl:ptPosition.gaprl};
    ctx.fillStyle =mainColor;
    ctx.beginPath();
    ctx.roundRect(
        introPosition.x,
        introPosition.y,
        4*introPosition.fontSize+2*introPosition.gaprl,
        introPosition.fontSize+introPosition.gapud*3, 10);
    ctx.fill();

    ctx.font=`${introPosition.fontSize}px sans-sarif`;
    ctx.fillStyle = `#ffffff`;
    ctx.fillText("自己紹介",introPosition.x+introPosition.gaprl,introPosition.y+introPosition.gapud+introPosition.fontSize)



    // 名前・アイコン-----------------------------------------------------
    drawProfileHeaderNameAndAvatar(ctx, getValue("name"), selectedFont, subColor, textColor);

    // 年齢：右上----------------------------------------------------
    ctx.font = `20px sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText("年齢", 80, 230);

    ctx.font = `50px "${selectedFont}", ${selectedFont}`;
    ctx.fillStyle = textColor;
    const age =document.getElementById("age").value
        ? document.getElementById("age").value 
        : "";
    ctx.fillText(age, 90, 280);

    const agelen = countChars(age);
    if (agelen > 0) {
        drawLine(ctx,[80,285],[95 + agelen*25,285],subColor,5,0.5);
    }else{
        drawLine(ctx,[80,285],[95 + 4*25,285],subColor,5,0.5);
    }



    // 活動エリア：年齢の横
    ctx.font = `20px sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText("活動エリア", 80, 340);

    ctx.font = `36px "${selectedFont}", sans-seif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("area"), 80, 390);

    const arealen = countChars(getValue("area"));
    if (arealen > 0) {
        drawLine(ctx,[75,395],[90 + arealen * 18,395],subColor,5,0.5);
    }else{
        drawLine(ctx,[75,395],[85 + 10*18,395],subColor,5,0.5);
    }

    // ぐり：ぐらの比率---------------------------
    ctx.textAlign = "center";
    const ggPosition={x:650,y:115,gap:80,fontSize:80}
    ctx.font = `30px sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText("ぐり  ：  ぐら", ggPosition.x,ggPosition.y);

    
    ctx.font = `${ggPosition.fontSize-10}px "${selectedFont}", sans-serif`;
    ctx.fillText(":", ggPosition.x, ggPosition.y+75);

    ctx.textAlign="right"
    ctx.font = `${ggPosition.fontSize}px "${selectedFont}", sans-seif`;
    ctx.fillStyle = textColor;
    ctx.fillText((document.getElementById("guri").value || "0") ,
    ggPosition.x-35,ggPosition.y+ggPosition.gap
    );
    drawLine(ctx,[ggPosition.x-(ggPosition.fontSize-5)*1.5-5,200],[ggPosition.x-(ggPosition.fontSize-10)/2,200],subColor,5,0.5);

    ctx.textAlign="left"
    ctx.fillText(
    (document.getElementById("gura").value || "0"),
    ggPosition.x+35,ggPosition.y+ggPosition.gap);
    drawLine(ctx,[ggPosition.x+(ggPosition.fontSize-5)*1.5+5,200],[ggPosition.x+(ggPosition.fontSize-10)/2,200],subColor,5,0.5);

    // 性別--------------------------------------
    ctx.textAlign="center"
    ctx.font = `20px sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText("性別", 300, 230);

    ctx.font = `50px "${selectedFont}", sans-seif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("gender") || "",350,280);

    const genderlen = countChars(getValue("gender")||"");
    if (genderlen > 0) {
        drawLine(ctx,[350-genderlen*25/2,285],[350 + genderlen*25/2,285],subColor,5,0.5);
    }else{
        drawLine(ctx,[350-2*25/2,285],[350 + 4*25/2,285],subColor,5,0.5);
    }

    // 募集相手----------------------------------
    const recruitPosition = {
    x: 550,       // 左端
    y: 300,       // 文字の縦位置
    fontSize: 40, // 文字サイズ
    gap: 35,      // 文字と円の余白
    itemGap: 15,   // 選択肢同士の間隔
    rowGap:70
    };

    ctx.font = `20px sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText("募集相手",recruitPosition.x,recruitPosition.y-40)

    // 2段に分けて配置
    const recruitRows = [
        ["紳士", "淑女"],
        ["両方", "募集なし"]
    ];

    ctx.font = `${recruitPosition.fontSize}px sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    const recruitSelect = document.getElementById("recruit");
    const selectedRecruit = Array.from(recruitSelect.selectedOptions)
        .map(option => option.textContent);
    // 同じ段の選択肢の間隔

    recruitRows.forEach((row, rowIndex) => {
        let x = recruitPosition.x;
        const y = recruitPosition.y + rowIndex * recruitPosition.rowGap;

        row.forEach(option => {
            const textWidth = ctx.measureText(option).width;

            // 選択肢の文字
            ctx.fillStyle = mainColor;
            ctx.fillText(option, x, y);

            // 選択されていたら〇を描く
            ctx.globalAlpha =0.5;
            if (selectedRecruit.includes(option)) {
                ctx.beginPath();
                ctx.ellipse(
                    x + textWidth / 2,
                    y,
                    textWidth / 2 + recruitPosition.gap / 2,
                    recruitPosition.fontSize * 0.8,
                    0,
                    0,
                    Math.PI * 2
                );

                ctx.strokeStyle = textColor;
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            ctx.globalAlpha =1;

            // 次の選択肢の位置
            x += textWidth + recruitPosition.itemGap + recruitPosition.gap;
        });
    });

    // 描画設定を戻す
    ctx.textBaseline = "alphabetic";

    //-----------部位関係--------------------------------------------
    const partsRows=[
        ["頭","耳","首"],
        ["腕","脇","脇腹"],
        ["胸","お腹","背中"],
        ["お尻","太もも","足裏"],
        ["デリケートゾーン"]
    ]
    const partsPosition = {
    x: 250,       // 左端
    y: 550,       // 文字の縦位置
    fontSize: 30, // 文字サイズ
    gap: 35,      // 文字と円の余白
    itemGap: 10,   // 選択肢同士の間隔
    rowGap:55
    };

    // HTMLで選択されている項目
    const likepartsSelect = document.getElementById("like_parts");

    const selectedlikepart = Array.from(
        document.querySelectorAll('input[name="like_parts"]:checked'))
            .map(input => input.nextElementSibling.textContent);

    const dislikePartsSelect = document.getElementById("dislike_parts");
    const selectedDislikeParts = Array.from(
        document.querySelectorAll('input[name="dislike_parts"]:checked'))
            .map(input =>input.nextElementSibling.textContent);

    // 文字の設定
    ctx.font = `${partsPosition.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    partsRows.forEach((row, rowIndex) => {
        const y = partsPosition.y + rowIndex * partsPosition.rowGap;

        // その行全体の幅を計算
        const widths = row.map(option => ctx.measureText(option).width);

        const totalWidth = widths.reduce((sum, width) => sum + width, 0)
            + (row.length - 1) * (partsPosition.itemGap + partsPosition.gap);

        // キャンバスの中央から、行全体の幅の半分だけ左へ
        let x = partsPosition.x - totalWidth / 2;

        row.forEach((option, index) => {
            const textWidth = widths[index];
            const centerX = x + textWidth / 2;

            ctx.fillStyle = mainColor;
            ctx.fillText(option, centerX, y);

            if (selectedlikepart.includes(option)) {
                ctx.beginPath();
                ctx.ellipse(
                    centerX,
                    y,
                    textWidth / 2 + partsPosition.gap / 2,
                    partsPosition.fontSize * 0.8,
                    0, 0, Math.PI * 2
                );

                ctx.strokeStyle = textColor;
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            if (selectedDislikeParts.includes(option)) {
                const size = partsPosition.fontSize * 0.35;

                ctx.beginPath();
                ctx.moveTo(centerX - size*3.5, y - size-1);
                ctx.lineTo(centerX + size*3.5, y + size+2);
                ctx.moveTo(centerX + size*3.5, y - size-1);
                ctx.lineTo(centerX - size*3.5, y + size+2);

                ctx.strokeStyle = `#c65b65`;
                ctx.lineWidth = 4;
                ctx.globalAlpha = 0.6;
                ctx.stroke();

                ctx.globalAlpha = 1;
            }
            


            x += textWidth + partsPosition.itemGap + partsPosition.gap;
        });
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    //シチュエーション--------------------------------------------------//

    const situPosition = {
    x: 1315,       // 左端
    y: 550,       // 文字の縦位置
    fontSize: 27, // 文字サイズ
    gap: 35,      // 文字と円の余白
    itemGap: 10,   // 選択肢同士の間隔
    rowGap:50
    };

    situRows=[
        ["ハードプレイ","ソフトプレイ"],
        ["フェザータッチ","目隠し"],
        ["ローション・オイル"],
        ["パウダー","ブラシ"],
        ["脱衣","罰ゲーム","言葉責め"],
        ["仕返し","人力拘束"],
        ["精神拘束","拘束具"]
    ]


    const likestuSelect = document.getElementById("like_situation");

    const selectedlikesitu = Array.from(
        document.querySelectorAll('input[name="like_situation"]:checked'))
            .map(input => input.nextElementSibling.textContent);

    const dislikestuSelect = document.getElementById("dislike_situation");

    const selectedDislikesitu = Array.from(
        document.querySelectorAll('input[name="dislike_situation"]:checked'))
            .map(input => input.nextElementSibling.textContent);

    // 文字の設定
    ctx.font = `${situPosition.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    situRows.forEach((row, rowIndex) => {
        const y = situPosition.y + rowIndex * situPosition.rowGap;

        // その行全体の幅を計算
        const widths = row.map(option => ctx.measureText(option).width);

        const totalWidth = widths.reduce((sum, width) => sum + width, 0)
            + (row.length - 1) * (situPosition.itemGap + situPosition.gap);

        // キャンバスの中央から、行全体の幅の半分だけ左へ
        let x = (situPosition.x - totalWidth) / 2;

        row.forEach((option, index) => {
            const textWidth = widths[index];
            const centerX = x + textWidth / 2;

            ctx.fillStyle = mainColor;
            ctx.fillText(option, centerX, y);

            if (selectedlikesitu.includes(option)) {
                ctx.beginPath();
                ctx.ellipse(
                    centerX,
                    y,
                    textWidth / 2 + situPosition.gap / 2,
                    situPosition.fontSize * 0.8,
                    0, 0, Math.PI * 2
                );

                ctx.strokeStyle = textColor;
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            if (selectedDislikesitu.includes(option)) {
                const size = situPosition.fontSize * 0.35;

                ctx.beginPath();
                ctx.moveTo(centerX - size*4, y - size-3);
                ctx.lineTo(centerX + size*4, y + size+6);
                ctx.moveTo(centerX + size*4, y - size-3);
                ctx.lineTo(centerX - size*4, y + size+6);

                ctx.strokeStyle = `#c65b65`;
                ctx.lineWidth = 4;
                ctx.globalAlpha = 0.7;
                ctx.stroke();

                ctx.globalAlpha = 1;
            }

            x += textWidth + situPosition.itemGap + situPosition.gap;
        });
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    ctx.font = `22px sans-serif`;
    ctx.fillStyle = mainColor;
    ctx.fillText("＜ 部位やプレイについて ＞",70,890);



    const tastetext = document.getElementById("taste_other").value;
    const tlines = tastetext.split("\n");

    const tlineCount = tastetext.split("\n").length;
    if(tlineCount<=1){
        tastefont = 30;
        tastey = 910;
    }else{
        tastefont = 27;
        tastey = 895;
    };

    const tastePosition = {
        x: 100,
        y: tastey,
        fontSize: tastefont,
        lineHeight: 35
    };

    ctx.font = `${tastePosition.fontSize}px "${selectedFont}", sans-seif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = textColor;

    tlines.forEach((line, index) => {
        ctx.fillText(
            line,
            tastePosition.x,
            tastePosition.y + index * tastePosition.lineHeight
        );
    });

    //自己紹介----------------------------------------------------
    const selfIntro_base = document.getElementById("introduction").value;

    const selfIntro = wrapText(selfIntro_base);

    const lines = selfIntro.split("\n");

    const lineCount = selfIntro.split("\n").length;
    if(lineCount<=1){
        introfont = 35;
        introy = 1080;
    }else{
        introfont =30;
        introy = 1055;
    };

    const selfintPosition = {
        x: 80,
        y: introy,
        fontSize: introfont,
        lineHeight: 40
    };

    ctx.font = `${selfintPosition.fontSize}px "${selectedFont}", sans-seif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    lines.forEach((line, index) => {
        ctx.fillText(
            line,
            selfintPosition.x,
            selfintPosition.y + index * selfintPosition.lineHeight
        );
    });



    const contactPosition = {
        x: 740,       // キャンバスの中央
        y: 1020,       // 1行目の高さ
        fontSize: 30,
        rowGap: 50,
        itemGap: 15,
        gap: 10
    };

    // 2段に分けて配置
    const contactRows = [
        ["LINE","DM"],
        [ "インスタ","イメプ"],
        ["その他","会う"]
    ];

    ctx.font = `${contactPosition.fontSize}px sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const contactIds = {
        "DM": "dm",
        "インスタ": "insta",
        "LINE": "line",
        "イメプ": "imagePlay",
        "その他": "other",
        "会う": "meeting"
    };


    ctx.font = `${contactPosition.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    contactRows.forEach((row, rowIndex) => {
        const y = contactPosition.y + rowIndex * contactPosition.rowGap;

        // その行全体の幅を計算
        const widths = row.map(option => ctx.measureText(option).width);

        const totalWidth = widths.reduce((sum, width) => sum + width, 0)
            + (row.length - 1) * (contactPosition.itemGap + contactPosition.gap);

        // 行全体を中央ぞろえ
        let x = contactPosition.x - totalWidth / 2;

        row.forEach((option, index) => {
            const textWidth = widths[index];
            const centerX = x + textWidth / 2;

            // 選択状態を取得
            const value = document.getElementById(contactIds[option]).value;

            let mark = "";
            
            if (value === "OK") {
                mark = "〇";
            } else if (value === "NG") {
                mark = "✕";
            } else if (value === "仲良くなってから") {
                mark = "△";
            }　else if(value=="歓迎"){
                mark = "◎";
            }

            // 項目名
            ctx.fillStyle = mainColor;
            ctx.fillText(option, centerX, y);

            // 選択状態に応じた印を文字に重ねる
            if (mark !== "") {
                ctx.save();

                ctx.font = `${contactPosition.fontSize + 8}px sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";

                ctx.strokeStyle = mark === "✕" ? "#c65b65" : textColor;
                ctx.lineWidth = 3;

                ctx.globalAlpha =0.6;
                if (mark === "〇") {
                    ctx.beginPath();
                    ctx.ellipse(
                        centerX,
                        y,
                        textWidth / 2 + contactPosition.gap / 2,
                        contactPosition.fontSize * 0.8,
                        0, 0, Math.PI * 2
                    );
                    ctx.stroke();
                } else if (mark === "✕") {
                    const size = contactPosition.fontSize * 0.35;

                ctx.beginPath();
                ctx.moveTo(centerX - size*3, y - size-1);
                ctx.lineTo(centerX + size*3, y + size+2);
                ctx.moveTo(centerX + size*3, y - size-1);
                ctx.lineTo(centerX - size*3, y + size+2);
                    ctx.stroke();
                } else if (mark === "△") {
                    const size = contactPosition.fontSize * 0.8;

                    ctx.beginPath();
                    ctx.moveTo(centerX, y - size);
                    ctx.lineTo(centerX - size, y + size * 0.7);
                    ctx.lineTo(centerX + size, y + size * 0.7);
                    ctx.closePath();
                    ctx.stroke();
                } else if(mark=="◎"){
                    const size = contactPosition.fontSize * 0.8;

                    ctx.beginPath();
                    ctx.ellipse(
                        centerX,
                        y,
                        textWidth / 2 + contactPosition.gap / 2,
                        contactPosition.fontSize * 0.8,
                        0, 0, Math.PI * 2
                    );
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.ellipse(
                        centerX,
                        y,
                        textWidth / 4 + contactPosition.gap / 2 ,
                        contactPosition.fontSize * 0.4,
                        0, 0, Math.PI * 2
                    );
                    ctx.stroke();
                };
                ctx.globalAlpha = 1;

                ctx.restore();
            }

            x += textWidth + contactPosition.itemGap + contactPosition.gap;
        });
    });
    ctx.fillStyle ="#0b0b0b4c";
    ctx.textAlign ="center";
    ctx.font = " 20px sans-serif";
    ctx.fillText("製作： そーた @sugoku_pidahan",450,1182);
    ctx.textAlign ="left";
}
function drawProfile() {
    const select = document.getElementById("select-layout") || document.getElementById("widever");
    const layout = select ? select.value : "default";

    const tasteOtherGroup = document.getElementById("tasteOtherGroup");
    if (tasteOtherGroup) {
        tasteOtherGroup.hidden = layout === "devide_two";
    }

    if (layout === "default") {
        drawProfile_default();
    } else if (layout === "devide_two") {
        drawProfile_devide_two();
    }
}

let profileAvatar = null;

document.querySelectorAll("input, select, textarea").forEach(element => {
    if (
        element.id === "generate" ||
        element.id === "fontSelect" ||
        element.id === "xId" ||
        element.id === "iconFile"
    ) return;

    element.addEventListener("input", drawProfileWithFont);
    element.addEventListener("change", drawProfileWithFont);
});

// ===== Xアイコン取得 & ローカル画像読み込み（GitHub Pages対応・CORS安全） =====
(function setupXAvatar() {
    const xIdInput = document.getElementById("xId");
    const fetchBtn = document.getElementById("fetchXIcon");
    const clearBtn = document.getElementById("clearXIcon");
    const fileInput = document.getElementById("iconFile");
    const statusEl = document.getElementById("xIconStatus");
    if (!xIdInput || !fetchBtn || !clearBtn || !fileInput || !statusEl) return;

    function setStatus(message, isError = false) {
        statusEl.textContent = message;
        statusEl.classList.toggle("is-error", isError);
    }

    function extractUsername(raw) {
        let text = raw.trim();
        if (!text) return "";
        text = text.replace(/^https?:\/\/(www\.)?(x\.com|twitter\.com)\//i, "");
        text = text.split(/[/?#]/)[0];
        text = text.replace(/^@+/, "");
        return text;
    }

    function loadCorsSafeImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                // Canvas保存時にTainted Canvasにならないか事前チェック
                try {
                    const testCanvas = document.createElement("canvas");
                    testCanvas.width = 16;
                    testCanvas.height = 16;
                    const testCtx = testCanvas.getContext("2d");
                    testCtx.drawImage(img, 0, 0, 16, 16);
                    testCanvas.toDataURL();
                    resolve(img);
                } catch (err) {
                    reject(err);
                }
            };
            img.onerror = () => reject(new Error("Image load failed"));
            img.src = url;
        });
    }

    async function fetchAvatar() {
        const username = extractUsername(xIdInput.value);
        if (!username) {
            setStatus("X IDを入力してください", true);
            return;
        }

        xIdInput.value = username;
        fetchBtn.disabled = true;
        setStatus("アイコンを取得中...");

        const encoded = encodeURIComponent(username);
        const candidates = [
            `https://unavatar.io/x/${encoded}?fallback=false`,
            `https://unavatar.io/twitter/${encoded}?fallback=false`
        ];

        let loaded = null;
        for (const url of candidates) {
            try {
                loaded = await loadCorsSafeImage(url);
                break;
            } catch {
                // 次の候補を試す
            }
        }

        fetchBtn.disabled = false;

        if (loaded) {
            profileAvatar = loaded;
            clearBtn.hidden = false;
            setStatus(`@${username} のアイコンを表示中`);
            drawProfile();
        } else {
            setStatus("取得できませんでした。ID確認か画像ファイルをお試しください", true);
        }
    }

    fetchBtn.addEventListener("click", fetchAvatar);
    xIdInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            e.preventDefault();
            fetchAvatar();
        }
    });

    clearBtn.addEventListener("click", () => {
        profileAvatar = null;
        fileInput.value = "";
        clearBtn.hidden = true;
        setStatus("");
        drawProfile();
    });

    fileInput.addEventListener("change", () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;

        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            profileAvatar = img;
            clearBtn.hidden = false;
            setStatus("選択した画像を表示中");
            drawProfile();
        };
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            setStatus("画像の読み込みに失敗しました", true);
        };
        img.src = objectUrl;
    });
})();

drawProfileWithFont();
fontSelect.addEventListener("change", drawProfileWithFont);

document.getElementById("downloadImage").addEventListener("click", function () {
    const canvas = document.getElementById("profileCanvas");

    canvas.toBlob(function (blob) {
        if (!blob) {
            alert("画像の作成に失敗しました。");
            return;
        }

        const fileName = "ぐりぐらプロフィール.png";

        // 通常のダウンロード（PC・共有できない環境用）
        function downloadFallback() {
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        // スマホ(タッチ端末)では共有メニューを開く → 「画像を保存」で写真に保存できる
        const isTouch = window.matchMedia("(pointer: coarse)").matches;
        const file = new File([blob], fileName, { type: "image/png" });

        if (isTouch && navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file] }).catch(error => {
                // 共有をキャンセルしただけなら何もしない
                if (error.name !== "AbortError") {
                    downloadFallback();
                }
            });
        } else {
            downloadFallback();
        }
    }, "image/png");
});

// ===== フォント選択：各フォントの見本ボタンを作る =====
(function buildFontPicker() {
    const picker = document.getElementById("fontPicker");
    if (!picker) return;

    function updateSelected() {
        picker.querySelectorAll(".font-chip").forEach(chip => {
            const selected = chip.dataset.font === fontSelect.value;
            chip.classList.toggle("is-selected", selected);
            chip.setAttribute("aria-selected", selected);
        });
    }

    fontSelect.querySelectorAll("optgroup").forEach(group => {
        const title = document.createElement("div");
        title.className = "font-group-title";
        title.textContent = group.label;
        picker.appendChild(title);

        const list = document.createElement("div");
        list.className = "font-group";

        group.querySelectorAll("option").forEach(option => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "font-chip";
            chip.dataset.font = option.value;
            chip.setAttribute("role", "option");

            const sample = document.createElement("span");
            sample.className = "font-sample";
            sample.style.fontFamily = `"${option.value}", sans-serif`;
            sample.textContent = "あいう Abc";

            const name = document.createElement("span");
            name.className = "font-name";
            name.textContent = option.textContent;

            chip.append(sample, name);
            chip.addEventListener("click", () => {
                fontSelect.value = option.value;
                updateSelected();
                drawProfileWithFont(); // フォント読み込みを待ってから再描画
            });

            list.appendChild(chip);
        });

        picker.appendChild(list);
    });

    updateSelected();
})();

// ===== レイアウト選択：画像付きポップアップ =====
(function setupLayoutPicker() {
    const select = document.getElementById("select-layout");
    const openBtn = document.getElementById("layoutPickerBtn");
    const currentLabel = document.getElementById("layoutCurrentLabel");
    const dialog = document.getElementById("layoutDialog");
    const closeBtn = document.getElementById("layoutClose");
    if (!select || !openBtn || !currentLabel || !dialog || !closeBtn) return;

    const cards = dialog.querySelectorAll(".layout-card");

    function syncUI() {
        const currentOption = select.options[select.selectedIndex];
        currentLabel.textContent = currentOption ? currentOption.textContent : "";
        cards.forEach(card => {
            card.classList.toggle("is-selected", card.dataset.layout === select.value);
        });
    }

    openBtn.addEventListener("click", () => {
        syncUI();
        dialog.showModal();
    });

    closeBtn.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => {
        if (e.target === dialog) dialog.close();
    });

    cards.forEach(card => {
        card.addEventListener("click", () => {
            select.value = card.dataset.layout;
            syncUI();
            drawProfileWithFont();
            dialog.close();
        });
    });

    syncUI();
})();

// ===== スマホ用：編集 / プレビュー の切り替え =====
document.body.dataset.view = "edit";

document.querySelectorAll(".mobile-tab").forEach(button => {
    button.addEventListener("click", () => {
        document.body.dataset.view = button.dataset.view;

        document.querySelectorAll(".mobile-tab").forEach(tab => {
            tab.classList.toggle("is-active", tab === button);
        });

        window.scrollTo({ top: 0 });
    });
});

// ===== ご意見をくれた方々 ===== /// # thanks
(function setupThanks() {
    // ここに追加していく（xid は @ なしで書く）
    const contributors = [
        { name: "れー｜くすぐり さん", xid: "ray_tkl" },
        { name: "Rio さん", xid: "gBL9IOForW33685" },
    ];

    const dialog = document.getElementById("thanksDialog");
    const list = document.getElementById("thanksList");
    if (!dialog || !list) return;

    contributors.forEach(person => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `https://x.com/${encodeURIComponent(person.xid)}`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";

        const name = document.createElement("span");
        name.className = "t-name";
        name.textContent = person.name;

        const id = document.createElement("span");
        id.className = "t-id";
        id.textContent = `@${person.xid}`;

        a.append(name, id);
        li.appendChild(a);
        list.appendChild(li);
    });

    document.getElementById("thanksBtn").addEventListener("click", () => dialog.showModal());
    document.getElementById("thanksClose").addEventListener("click", () => dialog.close());

    // 背景（ポップアップの外側）をタップしても閉じる
    dialog.addEventListener("click", e => {
        if (e.target === dialog) dialog.close();
    });
})();