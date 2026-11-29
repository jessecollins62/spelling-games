// Google Apps Script for the Spelling Game Show progress sheet.
// Paste this into Extensions > Apps Script in your Google Sheet. See SHEET-SETUP.md for the steps.
// Each finished game arrives as one row on the "Games" tab.

const TAB = 'Games';
const HEADERS = ['Date', 'List', 'Game', 'Words', 'Correct', '% correct', 'Words to practice', 'Score', 'Minutes', 'Details', 'ID'];
const GAME_NAMES = {
  curtain: 'Curtain Game', scramble: 'Word Scramble', decode: 'Code Breaker', morse: 'Morse Maker',
  blaster: 'Blaster', crossword: 'Crossword', wordguess: 'Word Guess', wordblitz: 'Word Blitz',
  wordhunt: 'Word Hunt', escape: 'Escape Room',
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const g = JSON.parse(e.postData.contents);
    const sheet = getTab();
    // skip a game that's already in the sheet (the page may send one twice)
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, HEADERS.length, last - 1, 1).getValues().flat() : [];
    if (!ids.includes(g.id)) {
      const text = v => String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&"); // never run as a formula
      sheet.appendRow([
        new Date(g.when), text(g.list), GAME_NAMES[g.game] || text(g.game), g.words, g.correct,
        g.words ? g.correct / g.words : '', text((g.missed || []).join(', ')), g.score === '' ? '' : g.score,
        g.seconds === '' ? '' : Math.round(g.seconds / 6) / 10, text(g.details), text(g.id),
      ]);
      sheet.getRange(sheet.getLastRow(), 6).setNumberFormat('0%');
    }
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

function getTab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(TAB);
  if (!sheet) sheet = ss.insertSheet(TAB);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('ddd mmm d, h:mm am/pm');
  }
  return sheet;
}

// Run this once from the Apps Script editor (pick "setup" and press Run) to make the tab and approve access.
function setup() {
  getTab();
}
