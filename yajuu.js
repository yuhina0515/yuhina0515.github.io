// 角色資料 (使用 JavaScript 物件)
const characters = [
    {
        name: "野獣先輩", //英文（中文解釋）：獸 - 動物，先輩 - 先輩
        nicknameList: ["田所浩二", "やじゅうせんぱい", "YaJyuuSeNPaI"],
        occupation: "学生 / 社会人", // 英文（中文解釋）：社會人 - 公司員
        age: "24歳 (当時)",  // 英文（中文解釋）：当時 - 當時，過去
        related: "アイスティー (紅茶)" // 英文（中文解釋）：紅茶 - Black Tea
    },
    {
        name: "MUR",
        nicknameList: ["MUR"],
        occupation: "空手部、智将",  // 英文（中文解釋）：智将 - 智慧將軍
        age: "N/A",
        related: "N/A"
    },
    {
        name: "KMR",
        nicknameList: ["KMR"],
        occupation: "空手部、被害担当",  // 英文（中文解釋）：被害担当 - 受害者 담당
        age: "N/A",
        related: "N/A"
    },
    {
        name: "遠野",
        nicknameList: ["遠野"],
        occupation: "N/A",
        age: "N/A",
        related: "N/A"
    }
];

// 獲取 infobox 元素
const infobox = document.querySelector(".infobox");

// 迴圈遍歷角色資料並產生 HTML 字串
characters.forEach(character => {
    const listItem = document.createElement("li");
    listItem.textContent = character.name;
    infobox.innerHTML += `<p><strong>愛称:</strong> ${character.nicknameList.join(", ")}</p>`;
    // 顯示其他資料
    infobox.innerHTML += `<p><strong>職業:</strong> ${character.occupation}</p>`
    infobox.innerHTML += `<p><strong>年齢:</strong> ${character.age}</p>`
    infobox.innerHTML += `<p><strong>関連:</strong> ${character.related}</p>`;

});


// 錯誤處理：如果找不到 infobox，則顯示錯誤訊息
if (!infobox) {
    console.error("找不到 infobox 元素");
}

// 邊界測試：確認資料是否正確顯示
// 檢查陣列長度是否正確
console.assert(characters.length === 4, "角色資料陣列長度不正確");

// 驗證野獣先輩的資料是否正確
console.assert(characters[0].name === "野獣先輩", "野獣先輩的資料不正確");

