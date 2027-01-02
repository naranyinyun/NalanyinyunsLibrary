/* This is a script to create a new post markdown file with front-matter */

import fs from "fs";
import path from "path";

function getDate() {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Shanghai",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(new Date());
	const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));

	return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}:${map.second}+08:00`;
}

function parseArgs(argv) {
	let fileName = "";
	let draft = false;
	let lang = "";
	let category = "";

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--draft") {
			draft = true;
		} else if (arg === "--lang" && argv[i + 1]) {
			lang = argv[++i];
		} else if (arg.startsWith("--lang=")) {
			lang = arg.slice("--lang=".length);
		} else if (arg === "--category" && argv[i + 1]) {
			category = argv[++i];
		} else if (arg.startsWith("--category=")) {
			category = arg.slice("--category=".length);
		} else if (!fileName) {
			fileName = arg;
		}
	}

	return { fileName, draft, lang, category };
}

const { fileName: rawFileName, draft, lang, category } = parseArgs(
	process.argv.slice(2),
);

if (!rawFileName) {
	console.error(`Error: No filename argument provided
Usage: bun run new-post -- <filename> [--draft] [--lang en|ja] [--category <name>]`);
	process.exit(1);
}

let fileName = rawFileName;
const fileExtensionRegex = /\.(md|mdx)$/i;
if (!fileExtensionRegex.test(fileName)) {
	fileName += ".md";
}

const normalizedLang = lang.trim();
const baseDir = "./src/content/posts/";
const targetDir =
	normalizedLang === "en" || normalizedLang === "ja"
		? path.join(baseDir, normalizedLang)
		: baseDir;
const fullPath = path.join(targetDir, fileName);

if (fs.existsSync(fullPath)) {
	console.error(`Error: File ${fullPath} already exists`);
	process.exit(1);
}

const dirPath = path.dirname(fullPath);
if (!fs.existsSync(dirPath)) {
	fs.mkdirSync(dirPath, { recursive: true });
}

const title = rawFileName.replace(fileExtensionRegex, "");
const content = `---
title: ${title}
published: ${getDate()}
description: ''
image: ''
tags: []
category: '${category.replace(/'/g, "''")}'
draft: ${draft}
lang: '${normalizedLang}'
---
`;

fs.writeFileSync(fullPath, content);

console.log(`Post ${fullPath} created`);
