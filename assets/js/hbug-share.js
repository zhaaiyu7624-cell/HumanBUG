(() => {
  "use strict";

  const DIMS = ["O", "C", "E", "A", "N"];
  const LABELS = {
    O: "开放性",
    C: "尽责性",
    E: "外向性",
    A: "宜人性",
    N: "情绪敏感度"
  };

  function encode(value) {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decode(token) {
    if (typeof token !== "string" || token.length < 8 || token.length > 12000) {
      throw new Error("链接数据无效");
    }
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function codeFromRaw(raw) {
    return DIMS.map(dim => raw[dim] >= 9 ? "H" : "L").join("");
  }

  function bugIdFromCode(code) {
    if (!/^[HL]{5}$/.test(code)) throw new Error("人格编码无效");
    const bits = code.replace(/H/g, "0").replace(/L/g, "1");
    return String(parseInt(bits, 2) + 1).padStart(3, "0");
  }

  function participant(source) {
    if (!source || typeof source !== "object" || !source.raw) {
      throw new Error("缺少参与者数据");
    }
    const raw = {};
    for (const dim of DIMS) {
      const value = Number(source.raw[dim]);
      if (!Number.isInteger(value) || value < 0 || value > 18) {
        throw new Error("人格维度分数无效");
      }
      raw[dim] = value;
    }
    const code = codeFromRaw(raw);
    const bugId = bugIdFromCode(code);
    if (source.code && source.code !== code) throw new Error("人格编码与分数不一致");
    if (source.bugId && source.bugId !== bugId) throw new Error("BUG编号与分数不一致");
    const percent = Object.fromEntries(DIMS.map(dim => [dim, Math.round(raw[dim] / 18 * 100)]));
    return {
      bugId,
      bugName: typeof source.bugName === "string" ? source.bugName.slice(0, 32) : "未知BUG",
      community: typeof source.community === "string" ? source.community.slice(0, 32) : "未知社区",
      code,
      raw,
      percent
    };
  }

  const PROFILES = {"001":["居委会主任","脑洞森林"],"002":["微信好友批发商","脑洞森林"],"003":["斗鸡","脑洞森林"],"004":["缺心眼","脑洞森林"],"005":["精神内耗王","脑洞森林"],"006":["地缚灵","脑洞森林"],"007":["警犬","脑洞森林"],"008":["电子候鸟","脑洞森林"],"009":["变色龙","脑洞森林"],"010":["一夜情","脑洞森林"],"011":["显眼包","脑洞森林"],"012":["叭叭者","脑洞森林"],"013":["菩萨","脑洞森林"],"014":["自我攻略","脑洞森林"],"015":["被害妄想","脑洞森林"],"016":["流浪猫","脑洞森林"],"017":["和平鸽","秩序堡垒"],"018":["监护人","秩序堡垒"],"019":["纪律委员","秩序堡垒"],"020":["预制人","秩序堡垒"],"021":["面团","秩序堡垒"],"022":["寄居蟹","秩序堡垒"],"023":["会计","秩序堡垒"],"024":["保安","秩序堡垒"],"025":["群主","能量交换站"],"026":["中央空调","能量交换站"],"027":["破防者","能量交换站"],"028":["大喇叭","能量交换站"],"029":["情绪垃圾桶","关系维修所"],"030":["蒜鸟蒜鸟","关系维修所"],"031":["玻璃心","情绪气象局"],"032":["尸体","中央缓冲广场"]};

  function createInviteUrl(result, baseUrl) {
    const sender = participant(result);
    const url = new URL("测试题.html", baseUrl);
    url.search = "";
    url.searchParams.set("invite", "2." + DIMS.map(dim => sender.raw[dim].toString(36)).join(""));
    return url.href;
  }

  function readInvite(token) {
    if (!token) return null;
    try {
      if (/^2\.[0-9a-i]{5}$/.test(token)) {
        const raw = Object.fromEntries(DIMS.map((dim,i)=>[dim,parseInt(token[i+2],36)]));
        const id = bugIdFromCode(codeFromRaw(raw));
        const [bugName, community] = PROFILES[id];
        return {sender: participant({raw,bugName,community})};
      }
      const data = decode(token);
      if (data.version !== 1 || !data.sender) return null;
      return {sender: participant(data.sender)};
    } catch {
      return null;
    }
  }

  function createPairToken(sender, friend) {
    return encode({
      version: 1,
      a: participant(sender),
      b: participant(friend),
      createdAt: Date.now()
    });
  }

  function readPair(token) {
    try {
      const data = decode(token);
      if (data.version !== 1 || !data.a || !data.b) return null;
      return {
        a: participant(data.a),
        b: participant(data.b),
        createdAt: Number.isFinite(data.createdAt) ? data.createdAt : null
      };
    } catch {
      return null;
    }
  }

  function pairUrl(token, baseUrl) {
    const url = new URL("好友合盘.html", baseUrl);
    url.search = "";
    url.searchParams.set("pair", token);
    return url.href;
  }

  window.HBUGShare = {
    dimensions: DIMS,
    labels: LABELS,
    encode,
    decode,
    participant,
    createInviteUrl,
    readInvite,
    createPairToken,
    readPair,
    pairUrl
  };
})();
