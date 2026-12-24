// ==UserScript==
// @name         Rentmen Inbox
// @description  A cleaner inbox for Rentmen messages: last 30 days, each person's city, quick replies.
// @version      1.15.0
// @match        https://appwebchat.rent.men/*
// @match        https://rent.men/*
// @match        https://*.rent.men/*
// @exclude      https://chatmedia.rent.men/*
// @run-at       document-start
// @inject-into  content
// @grant        GM.xmlHttpRequest
// @grant        GM.getValue
// @grant        GM.setValue
// @connect      rent.men
// @connect      api.anthropic.com
// @updateURL    https://raw.githubusercontent.com/juscallmechris/rentmen-inbox/main/dist/rentmen-inbox.meta.js
// @downloadURL  https://raw.githubusercontent.com/juscallmechris/rentmen-inbox/main/dist/rentmen-inbox.user.js
// ==/UserScript==
