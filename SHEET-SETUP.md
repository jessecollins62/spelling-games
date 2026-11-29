# Sending progress to a Google Sheet

Every finished game is saved in the browser he plays on (see the 📊 Progress tab). With these steps, each game is also
added as a row in a Google Sheet you own, so you can check it from your phone or any computer. It takes about 10 minutes, once.

## 1. Make the sheet and add the script

1. Go to https://sheets.new to make a new Google Sheet. Name it something like "Spelling progress".
2. In the sheet, choose **Extensions > Apps Script**. A code editor opens in a new tab.
3. Delete the code that's there (`function myFunction() {...}`), then paste in everything from `sheet-script.gs`
   (https://github.com/jessecollins62/spelling-games/blob/main/sheet-script.gs).
4. Press the 💾 **Save** icon.
5. In the menu next to **Run** at the top, pick **setup**, then press **Run**.
   Google asks you to approve access: choose your account, then **Advanced > Go to (project name) (unsafe) > Allow**.
   ("Unsafe" only means Google hasn't reviewed the script. It's your own script and it only touches this sheet.)
   A **Games** tab with column headings appears in the sheet.

## 2. Turn it into a web link

1. In the Apps Script tab, press **Deploy > New deployment**.
2. Click the ⚙️ gear next to "Select type" and pick **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**. ("Anyone" is needed so the game page can send rows.
   Nobody can read your sheet through it; it can only add rows.)
4. Press **Deploy**, then copy the **Web app URL**. It looks like `https://script.google.com/macros/s/.../exec`.

## 3. Connect the game page

On the computer he plays on:

1. Open the games and click the **📊 Progress** tab.
2. Open **🔗 Google Sheet** at the bottom, paste the link, and press **💾 Save**.

Every game saved so far is sent right away, and new games are sent when they finish. If the internet is off,
they wait and send later. Keep the link private: anyone who has it could add rows to your sheet.

Each browser keeps its own link, so do step 3 on every computer or tablet he plays on.

## If you change the script later

Use **Deploy > Manage deployments**, press ✏️ edit, set **Version: New version**, and press **Deploy**.
That keeps the same link. A brand-new deployment gives a new link, which you'd have to paste again.
