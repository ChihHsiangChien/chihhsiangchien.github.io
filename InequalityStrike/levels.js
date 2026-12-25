// 將關卡資料設為全域變數，以便 game.js 可以存取
window.gameLevels = [
    {
        levelId: "第一關：基礎瞄準",
        difficulty: "入門",
        maxMissiles: 2,
        maxAdvancedMissiles: 0,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 2,
        availableTerms: ["x", "y"],
        allowedOperators: ["="],
        targetBuildings: [
            {x: 3, y: 2, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "使用等號設定 x 與 y 座標，精準命中單一目標"
    },
    {
        levelId: "第二關：範圍掃蕩",
        difficulty: "入門",
        maxMissiles: 3,
        maxAdvancedMissiles: 0,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 3,
        availableTerms: ["x", "y"],
        allowedOperators: ["=", "≥", "≤"],
        targetBuildings: [
            {x: -2, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: 0, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: 2, y: 0, z: 0, color: 0xA5A5A5, height: 3}
        ],
        description: "結合等號與不等式，一次涵蓋軸線上的多個目標"
    },
    {
        levelId: "第三關：負向座標",
        difficulty: "基礎",
        maxMissiles: 3,
        maxAdvancedMissiles: 1,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 4,
        availableTerms: ["x", "y", "-x", "-y"],
        allowedOperators: [">", "<", "≥", "≤", "="],
        targetBuildings: [
            {x: -3, y: -2, z: 0, color: 0xA5A5A5, height: 2},
            {x: -1, y: -2, z: 0, color: 0xA5A5A5, height: 3}
        ],
        description: "練習負號項 (-x, -y) 與不等式方向的變化"
    },
    {
        levelId: "第四關：對角線突襲",
        difficulty: "基礎",
        maxMissiles: 5,
        maxAdvancedMissiles: 1,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 3,
        availableTerms: ["x", "y", "x + y", "x - y"],
        allowedOperators: ["=", "≥", "≤"],
        targetBuildings: [
            {x: -2, y: -2, z: 0, color: 0xA5A5A5, height: 2},
            {x: 0, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: 2, y: 2, z: 0, color: 0xA5A5A5, height: 3}
        ],
        description: "利用 x - y = 0 鎖定對角線，並限制範圍"
    },
    {
        levelId: "第五關：矩形封鎖",
        difficulty: "基礎",
        maxMissiles: 2,
        maxAdvancedMissiles: 1,
        missileRadius: 1,
        advancedMissileRadius: 2.5,
        maxInequalitiesPerShot: 4,
        availableTerms: ["x", "y"],
        allowedOperators: [">", "<", "≥", "≤"],
        targetBuildings: [
            {x: 1, y: 1, z: 0, color: 0xA5A5A5, height: 2},
            {x: 1, y: 3, z: 0, color: 0xA5A5A5, height: 2},
            {x: 3, y: 1, z: 0, color: 0xA5A5A5, height: 3},
            {x: 3, y: 3, z: 0, color: 0xA5A5A5, height: 3}
        ],
        description: "用高級飛彈的大半徑，瞄準中心點一舉摧毀四棟建築"
    },
    {
        levelId: "第六關：狹長通道",
        difficulty: "進階",
        maxMissiles: 4,
        maxAdvancedMissiles: 1,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 4,
        availableTerms: ["x", "y", "y-2x"],
        allowedOperators: [">", "<", "≥", "≤", "="],
        targetBuildings: [
            {x: -1, y: -2, z: 0, color: 0xA5A5A5, height: 2},
            {x: 1, y: 2, z: 0, color: 0xA5A5A5, height: 2},
            {x: 2, y: 4, z: 0, color: 0xA5A5A5, height: 2},
            {x: 3, y: 6, z: 0, color: 0xA5A5A5, height: 3}
        ],
        description: "沿著斜線 y = 2x 設定邊界，清除通道內的敵軍"
    },
    {
        levelId: "第七關：錯位夾擊",
        difficulty: "進階",
        maxMissiles: 4,
        maxAdvancedMissiles: 2,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 4,
        availableTerms: ["x", "y", "x + y", "x - y"],
        allowedOperators: [">", "<", "≥", "≤", "="],
        targetBuildings: [
            {x: 1, y: 4, z: 0, color: 0xA5A5A5, height: 2},
            {x: 4, y: 1, z: 0, color: 0xA5A5A5, height: 3},
            {x: -1, y: -4, z: 0, color: 0xA5A5A5, height: 2},
            {x: -4, y: -1, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "結合 x + y 與 x - y，精準打擊對稱分布的目標"
    },
    {
        levelId: "第八關：象限對稱",
        difficulty: "進階",
        maxMissiles: 4,
        maxAdvancedMissiles: 0,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 2,
        availableTerms: ["x", "y", "abs(x)", "abs(y)"],
        allowedOperators: ["=", "≥", "≤"],
        targetBuildings: [
            {x: 3, y: 3, z: 0, color: 0xA5A5A5, height: 2},
            {x: -3, y: 3, z: 0, color: 0xA5A5A5, height: 2},
            {x: 3, y: -3, z: 0, color: 0xA5A5A5, height: 2},
            {x: -3, y: -3, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "使用絕對值 abs(x) 與 abs(y)，一次鎖定四個象限的目標"
    },
    {
        levelId: "第九關：菱形包圍",
        difficulty: "進階",
        maxMissiles: 4,
        maxAdvancedMissiles: 1,
        missileRadius: 1,
        advancedMissileRadius: 2.5,
        maxInequalitiesPerShot: 3,
        availableTerms: ["x", "y", "abs(x)+abs(y)"],
        allowedOperators: ["=", "<", "≤", ">", "≥"],
        targetBuildings: [
            {x: 2, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: -2, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: 0, y: 2, z: 0, color: 0xA5A5A5, height: 2},
            {x: 0, y: -2, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "利用菱形不等式 abs(x)+abs(y) 將分散的目標一網打盡"
    },
    {
        levelId: "第十關：雙重夾擊",
        difficulty: "挑戰",
        maxMissiles: 4,
        maxAdvancedMissiles: 2,
        missileRadius: 1,
        advancedMissileRadius: 2.5,
        maxInequalitiesPerShot: 4,
        availableTerms: ["x", "y", "abs(x)", "abs(y)"],
        allowedOperators: [">", "<", "≥", "≤", "="],
        targetBuildings: [
            {x: -7, y: 4, z: 0, color: 0xA5A5A5, height: 3},
            {x: -5, y: 4, z: 0, color: 0xA5A5A5, height: 2},
            {x: 5, y: -4, z: 0, color: 0xA5A5A5, height: 3},
            {x: 7, y: -4, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "用絕對值與高級飛彈，同時涵蓋左右兩個分離的區域"
    },
    {
        levelId: "第十一關：環形區域",
        difficulty: "挑戰",
        maxMissiles: 4,
        maxAdvancedMissiles: 0,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 2,
        availableTerms: ["x", "y", "x^2+y^2"],
        allowedOperators: ["=", "≥", "≤", ">", "<"],
        targetBuildings: [
            {x: 4, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: -4, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: 0, y: 4, z: 0, color: 0xA5A5A5, height: 3},
            {x: 0, y: -4, z: 0, color: 0xA5A5A5, height: 3}
        ],
        description: "利用圓形方程式 x^2+y^2，精準打擊圓周上的目標"
    },
    {
        levelId: "第十二關：中心開花",
        difficulty: "挑戰",
        maxMissiles: 6,
        maxAdvancedMissiles: 2,
        missileRadius: 1,
        advancedMissileRadius: 3,
        maxInequalitiesPerShot: 3,
        availableTerms: ["x", "y", "x^2+y^2"],
        allowedOperators: [">", "<", "≥", "≤", "="],
        targetBuildings: [
            {x: 3, y: 4, z: 0, color: 0xA5A5A5, height: 2},
            {x: -4, y: -3, z: 0, color: 0xA5A5A5, height: 3},
            {x: 5, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: 0, y: -5, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "目標皆位於半徑為 5 的圓周上，結合象限限制精準打擊"
    },
    {
        levelId: "第十三關：拋物線轟炸",
        difficulty: "大師",
        maxMissiles: 5,
        maxAdvancedMissiles: 1,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 3,
        availableTerms: ["x", "y", "y-x^2", "x^2-y"],
        allowedOperators: ["=", ">", "<", "≥", "≤"],
        targetBuildings: [
            {x: 0, y: 0, z: 0, color: 0xA5A5A5, height: 2},
            {x: 1, y: 1, z: 0, color: 0xA5A5A5, height: 2},
            {x: -1, y: 1, z: 0, color: 0xA5A5A5, height: 2},
            {x: 2, y: 4, z: 0, color: 0xA5A5A5, height: 3},
            {x: -2, y: 4, z: 0, color: 0xA5A5A5, height: 3}
        ],
        description: "利用拋物線 y - x^2 = 0，打擊曲線排列的目標"
    },
    {
        levelId: "第十四關：精密分配",
        difficulty: "大師",
        maxMissiles: 4,
        maxAdvancedMissiles: 2,
        missileRadius: 1,
        advancedMissileRadius: 2,
        maxInequalitiesPerShot: 4,
        availableTerms: ["x", "y", "x+y", "x-y"],
        allowedOperators: [">", "<", "≥", "≤", "="],
        targetBuildings: [
            {x: 5, y: 5, z: 0, color: 0xA5A5A5, height: 3},
            {x: 6, y: 6, z: 0, color: 0xA5A5A5, height: 3},
            {x: 5, y: 6, z: 0, color: 0xA5A5A5, height: 3},
            {x: -5, y: -5, z: 0, color: 0xA5A5A5, height: 2},
            {x: -5, y: -6, z: 0, color: 0xA5A5A5, height: 2},
            {x: -6, y: -5, z: 0, color: 0xA5A5A5, height: 2},
            {x: -6, y: -6, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "善用兩枚高級飛彈的覆蓋半徑，解決兩群密集的目標"
    },
    {
        levelId: "第十五關：終極挑戰",
        difficulty: "大師",
        maxMissiles: 6,
        maxAdvancedMissiles: 2,
        missileRadius: 1,
        advancedMissileRadius: 3,
        maxInequalitiesPerShot: 5,
        availableTerms: ["x", "y", "x^2+y^2", "abs(x)", "abs(y)", "x+y", "x-y"],
        allowedOperators: [">", "<", "≥", "≤", "="],
        targetBuildings: [
            {x: 0, y: 8, z: 0, color: 0xA5A5A5, height: 4},
            {x: 8, y: 0, z: 0, color: 0xA5A5A5, height: 4},
            {x: 0, y: -8, z: 0, color: 0xA5A5A5, height: 4},
            {x: -8, y: 0, z: 0, color: 0xA5A5A5, height: 4},
            {x: 4, y: 4, z: 0, color: 0xA5A5A5, height: 2},
            {x: -4, y: 4, z: 0, color: 0xA5A5A5, height: 2},
            {x: 4, y: -4, z: 0, color: 0xA5A5A5, height: 2},
            {x: -4, y: -4, z: 0, color: 0xA5A5A5, height: 2}
        ],
        description: "綜合運用圓形與絕對值不等式，完成最終打擊任務"
    }
];
