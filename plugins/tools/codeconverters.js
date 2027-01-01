const COMMANDS = ["casetoplugin", "cjstoesm", "esmtocjs", "plugintocase"];

const pluginConfig = {
  name: COMMANDS,
  alias: ["case2plugin", "caseconvert", "cjs2esm", "cjsconvert", "esm2cjs", "esmconvert", "plugin2case", "pluginconvert"],
  category: "tools",
  description: "Konversi kode switch-case, plugin, CommonJS, dan ESM",
  usage: ".casetoplugin | .cjstoesm | .esmtocjs | .plugintocase",
  example: ".cjstoesm (reply kode CommonJS)",
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function findBlockEnd(source, openIndex) {
  let depth = 0;
  let quote = "";
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let index = openIndex; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === "*" && next === "/") {
        blockComment = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === quote) {
        quote = "";
      }
      continue;
    }
    if (char === "/" && next === "/") {
      lineComment = true;
      index += 1;
      continue;
    }
    if (char === "/" && next === "*") {
      blockComment = true;
      index += 1;
      continue;
    }
    if (char === "'" || char === "\"" || char === "`") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function extractHandlerBody(code, pattern) {
  const match = pattern.exec(code);
  if (!match) return "";
  const openIndex = code.indexOf("{", match.index + match[0].length - 1);
  if (openIndex < 0) return "";
  const closeIndex = findBlockEnd(code, openIndex);
  return closeIndex < 0 ? "" : code.slice(openIndex + 1, closeIndex).trim();
}

function getCaseData(code) {
  const matches = [...code.matchAll(/case\s+["']([^"']+)["']\s*:/g)];
  if (!matches.length) throw new Error("Tidak ditemukan case command yang valid.");

  const aliases = [...new Set(matches.map((match) => match[1]))];
  const first = matches[0];
  const afterColon = first.index + first[0].length;
  const openBrace = code.indexOf("{", afterColon);
  let body = "";

  if (openBrace >= 0 && code.slice(afterColon, openBrace).trim() === "") {
    const closeBrace = findBlockEnd(code, openBrace);
    if (closeBrace < 0) throw new Error("Blok case tidak memiliki kurung kurawal penutup.");
    body = code.slice(openBrace + 1, closeBrace).trim();
  } else {
    const nextCase = code.slice(afterColon).search(/\n\s*case\s+["']/);
    const breakAt = code.slice(afterColon).search(/\bbreak\s*;?/);
    const stopAt = breakAt >= 0 ? breakAt : nextCase;
    body = code.slice(afterColon, stopAt >= 0 ? afterColon + stopAt : code.length).trim();
  }

  if (!body) throw new Error("Isi body case tidak ditemukan.");
  const tags = code.match(/\/\/\s*tags?\s*:\s*([^\n]+)/i)?.[1]?.trim() || "tools";
  return { command: aliases[0], aliases: aliases.slice(1), body, tags };
}

function convertCaseToPlugin(code) {
  const { command, aliases, body, tags } = getCaseData(code);
  const pluginName = JSON.stringify(command);
  const aliasList = JSON.stringify(aliases);
  const indentedBody = body.split("\n").map((line) => `    ${line}`).join("\n");
  return `const pluginConfig = {
  name: ${pluginName},
  alias: ${aliasList},
  category: ${JSON.stringify(tags)},
  description: "Converted from switch-case",
  usage: ".${command}",
  example: ".${command}",
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock, text, prefix, command }) {
  const conn = sock;
  const usedPrefix = prefix || m.prefix || ".";
  const args = m.args || [];
  const reply = (message) => m.reply(message);
${indentedBody}
}

export { pluginConfig as config, handler };`;
}

function convertCjsToEsm(code) {
  let result = code;
  const namedExports = [];
  let defaultExport = "";

  result = result.replace(
    /(?:const|let|var)\s*\{\s*([^}]+)\s*\}\s*=\s*require\s*\(\s*(['"])([^'"]+)\2\s*\)\s*;?/g,
    (_match, imports, _quote, modulePath) => {
      const bindings = imports.split(",").map((item) => {
        const [name, alias] = item.trim().split(/\s*:\s*/);
        return alias ? `${name.trim()} as ${alias.trim()}` : name.trim();
      });
      return `import { ${bindings.join(", ")} } from ${JSON.stringify(modulePath)};`;
    },
  );
  result = result.replace(
    /(?:const|let|var)\s+(\w+)\s*=\s*require\s*\(\s*(['"])([^'"]+)\2\s*\)\.default\s*;?/g,
    (_match, name, _quote, modulePath) => `import ${name} from ${JSON.stringify(modulePath)};`,
  );
  result = result.replace(
    /(?:const|let|var)\s+(\w+)\s*=\s*require\s*\(\s*(['"])([^'"]+)\2\s*\)\.(\w+)\s*;?/g,
    (_match, name, _quote, modulePath, property) =>
      `import { ${property}${name === property ? "" : ` as ${name}`} } from ${JSON.stringify(modulePath)};`,
  );
  result = result.replace(
    /(?:const|let|var)\s+(\w+)\s*=\s*require\s*\(\s*(['"])([^'"]+)\2\s*\)\s*;?/g,
    (_match, name, _quote, modulePath) => `import ${name} from ${JSON.stringify(modulePath)};`,
  );
  result = result.replace(
    /^require\s*\(\s*(['"])([^'"]+)\1\s*\)\s*;?/gm,
    (_match, _quote, modulePath) => `import ${JSON.stringify(modulePath)};`,
  );

  result = result.replace(/module\.exports\s*=\s*\{([^}]+)\}\s*;?/g, (_match, exports) => {
    const names = exports.split(",").map((item) => {
      const [key, value] = item.trim().split(/\s*:\s*/);
      return value ? `${value.trim()} as ${key.trim()}` : key.trim();
    });
    namedExports.push(...names);
    return "";
  });
  result = result.replace(
    /module\.exports\s*=\s*(async\s+)?function\s*([\w$]*)\s*\(/g,
    (_match, asyncKeyword, name) => `export default ${asyncKeyword || ""}function ${name || ""}(`,
  );
  result = result.replace(
    /module\.exports\s*=\s*(async\s*)?(\([^)]*\)|[\w$]+)\s*=>/g,
    (_match, asyncKeyword, parameters) => `export default ${asyncKeyword || ""}${parameters} =>`,
  );
  result = result.replace(/module\.exports\s*=\s*(\w+)\s*;?/g, (_match, name) => {
    defaultExport = name;
    return "";
  });
  result = result.replace(/exports\.(\w+)\s*=\s*(\w+)\s*;?/g, (_match, key, value) => {
    namedExports.push(key === value ? key : `${value} as ${key}`);
    return "";
  });

  if (defaultExport) result += `\nexport default ${defaultExport};`;
  if (namedExports.length) result += `\nexport { ${[...new Set(namedExports)].join(", ")} };`;
  return result.replace(/\n{3,}/g, "\n\n").trim();
}

function convertEsmToCjs(code) {
  let result = code;
  const namedExports = [];
  let defaultExport = "";

  result = result.replace(
    /export\s*\*\s*from\s+(['"])([^'"]+)\1\s*;?/g,
    (_match, _quote, modulePath) => `Object.assign(module.exports, require(${JSON.stringify(modulePath)}));`,
  );
  result = result.replace(
    /export\s*\{\s*([^}]+)\s*\}\s*from\s+(['"])([^'"]+)\2\s*;?/g,
    (_match, exports, _quote, modulePath) => {
      const bindings = exports.split(",").map((item) => {
        const [name, alias] = item.trim().split(/\s+as\s+/);
        return { name: name.trim(), alias: alias?.trim() || name.trim() };
      });
      const assignments = bindings.map(({ name, alias }) => `${alias}: source.${name}`);
      return `Object.assign(module.exports, ((source) => ({ ${assignments.join(", ")} }))(require(${JSON.stringify(modulePath)})));`;
    },
  );
  result = result.replace(
    /import\s+(\w+)\s*,\s*\{\s*([^}]+)\s*\}\s*from\s+(['"])([^'"]+)\3\s*;?/g,
    (_match, defaultName, named, _quote, modulePath) => {
      const bindings = named.split(",").map((item) => {
        const [name, alias] = item.trim().split(/\s+as\s+/);
        return alias ? `${name.trim()}: ${alias.trim()}` : name.trim();
      });
      return `const ${defaultName} = require(${JSON.stringify(modulePath)});\nconst { ${bindings.join(", ")} } = require(${JSON.stringify(modulePath)});`;
    },
  );
  result = result.replace(
    /import\s+\*\s+as\s+(\w+)\s+from\s+(['"])([^'"]+)\2\s*;?/g,
    (_match, name, _quote, modulePath) => `const ${name} = require(${JSON.stringify(modulePath)});`,
  );
  result = result.replace(
    /import\s*\{\s*([^}]+)\s*\}\s*from\s+(['"])([^'"]+)\2\s*;?/g,
    (_match, imports, _quote, modulePath) => {
      const bindings = imports.split(",").map((item) => {
        const [name, alias] = item.trim().split(/\s+as\s+/);
        return alias ? `${name.trim()}: ${alias.trim()}` : name.trim();
      });
      return `const { ${bindings.join(", ")} } = require(${JSON.stringify(modulePath)});`;
    },
  );
  result = result.replace(
    /import\s+(\w+)\s+from\s+(['"])([^'"]+)\2\s*;?/g,
    (_match, name, _quote, modulePath) => `const ${name} = require(${JSON.stringify(modulePath)});`,
  );
  result = result.replace(
    /^import\s+(['"])([^'"]+)\1\s*;?/gm,
    (_match, _quote, modulePath) => `require(${JSON.stringify(modulePath)});`,
  );

  result = result.replace(
    /export\s+default\s+(async\s+)?function\s*([\w$]*)\s*\(/g,
    (_match, asyncKeyword, name) => {
      defaultExport = name || "__default__";
      return name
        ? `${asyncKeyword || ""}function ${name}(`
        : `const __default__ = ${asyncKeyword || ""}function (`;
    },
  );
  result = result.replace(
    /export\s+default\s+class\s*([\w$]*)\s*\{/g,
    (_match, name) => {
      defaultExport = name || "__default__";
      return name ? `class ${name} {` : "const __default__ = class {";
    },
  );
  result = result.replace(
    /export\s+default\s+(async\s*)?\(([^)]*)\)\s*=>/g,
    (_match, asyncKeyword, parameters) => {
      defaultExport = "__default__";
      return `const __default__ = ${asyncKeyword || ""}(${parameters}) =>`;
    },
  );
  result = result.replace(
    /export\s+default\s+(async\s+)?([\w$]+)\s*=>/g,
    (_match, asyncKeyword, parameter) => {
      defaultExport = "__default__";
      return `const __default__ = ${asyncKeyword || ""}${parameter} =>`;
    },
  );
  result = result.replace(/export\s+default\s+([\w$]+)\s*;?/g, (_match, value) => {
    if (!defaultExport) defaultExport = value;
    return "";
  });
  result = result.replace(/export\s*\{\s*([^}]+)\s*\}\s*;?/g, (_match, exports) => {
    namedExports.push(...exports.split(",").map((item) => {
      const [name, alias] = item.trim().split(/\s+as\s+/);
      return alias ? `${alias.trim()}: ${name.trim()}` : name.trim();
    }));
    return "";
  });
  result = result.replace(/export\s+(const|let|var)\s+([\w$]+)\s*=/g, (_match, declaration, name) => {
    namedExports.push(name);
    return `${declaration} ${name} =`;
  });
  result = result.replace(/export\s+(async\s+)?function\s+([\w$]+)/g, (_match, asyncKeyword, name) => {
    namedExports.push(name);
    return `${asyncKeyword || ""}function ${name}`;
  });
  result = result.replace(/export\s+class\s+([\w$]+)/g, (_match, name) => {
    namedExports.push(name);
    return `class ${name}`;
  });

  if (defaultExport) result += `\nmodule.exports = ${defaultExport};`;
  if (namedExports.length) {
    result += `\nmodule.exports = { ...(module.exports || {}), ${[...new Set(namedExports)].join(", ")} };`;
  }
  return result.replace(/\n{3,}/g, "\n\n").trim();
}

function getPluginCommands(code) {
  const name = code.match(/\bname\s*:\s*["']([^"']+)["']/)?.[1];
  const nameArray = code.match(/\bname\s*:\s*\[([^\]]*)\]/)?.[1];
  const aliasArray = code.match(/\balias\s*:\s*\[([^\]]*)\]/)?.[1] || "";
  const legacyHelp = code.match(/handler\.help\s*=\s*\[([^\]]*)\]/)?.[1] || "";
  const quotedNames = (value) => [...value.matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
  const names = nameArray ? quotedNames(nameArray) : name ? [name] : quotedNames(legacyHelp);
  const aliases = quotedNames(aliasArray);
  return [...new Set([...names, ...aliases])];
}

function convertPluginToCase(code) {
  const functionBody = extractHandlerBody(
    code,
    /(?:async\s+)?function\s+handler\s*\([^)]*\)\s*\{/,
  ) || extractHandlerBody(
    code,
    /(?:const|let|var)\s+handler\s*=\s*(?:async\s*)?\([^)]*\)\s*=>\s*\{/,
  );
  if (!functionBody) throw new Error("Handler plugin tidak ditemukan.");
  const commands = getPluginCommands(code);
  if (!commands.length) throw new Error("Nama command atau alias tidak ditemukan.");
  const tags = code.match(/\bcategory\s*:\s*["']([^"']+)["']/)?.[1]
    || code.match(/handler\.tags\s*=\s*\[["']([^"']+)["']/)?.[1]
    || "tools";
  const body = `const sock = conn;\nconst usedPrefix = prefix;\n${functionBody}`;
  return `// tags: ${tags}\n${commands.map((command) =>
    `case ${JSON.stringify(command)}: {\n${body.split("\n").map((line) => `    ${line}`).join("\n")}\n}\nbreak;`,
  ).join("\n\n")}`;
}

function createPluginHelp(prefix, command) {
  const examples = {
    casetoplugin: `Reply kode switch-case dengan ${prefix}${command}.`,
    cjstoesm: `Reply kode CommonJS dengan ${prefix}${command}.`,
    esmtocjs: `Reply kode ESM dengan ${prefix}${command}.`,
    plugintocase: `Reply kode plugin dengan ${prefix}${command}.`,
  };
  return `🧩 *KONVERTER KODE*\n\n${examples[command] || "Reply kode yang ingin dikonversi dengan command ini."}`;
}

async function sendOutput(m, sock, output, command) {
  if (output.length <= 3200) return m.reply(`\`\`\`js\n${output}\n\`\`\``);
  if (!sock?.sendMessage) return m.reply(output);
  return sock.sendMessage(
    m.chat,
    {
      document: Buffer.from(output, "utf8"),
      fileName: `${command}.js`,
      mimetype: "application/javascript",
    },
    { quoted: m.raw || m },
  );
}

async function handler(m, { sock, text = "", command = "" }) {
  const invokedCommand = String(command || m.command || "").toLowerCase();
  const code = String(m.quotedBody || text || "").trim();
  if (!code) return m.reply(createPluginHelp(m.prefix || ".", invokedCommand));

  try {
    const converters = {
      casetoplugin: convertCaseToPlugin,
      cjstoesm: convertCjsToEsm,
      esmtocjs: convertEsmToCjs,
      plugintocase: convertPluginToCase,
      case2plugin: convertCaseToPlugin,
      caseconvert: convertCaseToPlugin,
      cjs2esm: convertCjsToEsm,
      cjsconvert: convertCjsToEsm,
      esm2cjs: convertEsmToCjs,
      esmconvert: convertEsmToCjs,
      plugin2case: convertPluginToCase,
      pluginconvert: convertPluginToCase,
    };
    const convert = converters[invokedCommand];
    if (!convert) return m.reply("Command konversi tidak dikenali. Gunakan .casetoplugin, .cjstoesm, .esmtocjs, atau .plugintocase.");
    return await sendOutput(m, sock, convert(code), invokedCommand);
  } catch (error) {
    return m.reply(`❌ Gagal mengonversi kode: ${error.message}`);
  }
}

export { pluginConfig as config, handler };
