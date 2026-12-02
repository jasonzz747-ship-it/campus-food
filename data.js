// 食在校園：可直接編輯這裡的店家、菜單、評論與知名度資料。
// 在網站「管理」中點「還原預設資料」，即可套用更新後的預設內容。
window.DEMO_DATA = {
  "restaurants": [
    {
      "id": "R001",
      "name": "校園雞腿飯",
      "category": "便當",
      "taste": "濃郁",
      "description": "香煎雞腿搭配雙拼蔬菜，份量實在。",
      "hours": "週一～週五 11:00–19:30",
      "address": "校園美食街 A01",
      "phone": "",
      "menu": [
        {
          "name": "招牌雞腿飯",
          "price": 95
        },
        {
          "name": "滷肉飯",
          "price": 55
        },
        {
          "name": "荷包蛋",
          "price": 15
        },
        {
          "name": "燙青菜",
          "price": 35
        }
      ]
    },
    {
      "id": "R002",
      "name": "老地方鍋燒",
      "category": "麵食",
      "taste": "清淡",
      "description": "蛤蜊蔬菜湯頭與多樣麵條可選。",
      "hours": "週一～週日 11:00–21:00",
      "address": "校園美食街 A03",
      "phone": "",
      "menu": [
        {
          "name": "海鮮鍋燒意麵",
          "price": 95
        },
        {
          "name": "蛤蜊烏龍麵",
          "price": 105
        },
        {
          "name": "鍋燒冬粉",
          "price": 85
        },
        {
          "name": "加蛋",
          "price": 15
        }
      ]
    },
    {
      "id": "R003",
      "name": "日式咖哩屋",
      "category": "日式",
      "taste": "濃郁",
      "description": "帶甜味的濃厚咖哩，搭配香酥豬排。",
      "hours": "週二～週日 11:30–20:30",
      "address": "校園南門餐飲區 B02",
      "phone": "",
      "menu": [
        {
          "name": "豬排咖哩飯",
          "price": 135
        },
        {
          "name": "雞肉咖哩飯",
          "price": 120
        },
        {
          "name": "可樂餅",
          "price": 45
        },
        {
          "name": "紅茶",
          "price": 25
        }
      ]
    },
    {
      "id": "R004",
      "name": "早安蛋餅",
      "category": "早餐",
      "taste": "清淡",
      "description": "現煎蛋餅、吐司及熱奶茶。",
      "hours": "週一～週六 06:30–12:30",
      "address": "校園東門早餐街 05",
      "phone": "",
      "menu": [
        {
          "name": "原味蛋餅",
          "price": 35
        },
        {
          "name": "起司蛋餅",
          "price": 45
        },
        {
          "name": "培根吐司",
          "price": 50
        },
        {
          "name": "奶茶",
          "price": 30
        }
      ]
    },
    {
      "id": "R005",
      "name": "韓味拌飯",
      "category": "韓式",
      "taste": "辣味",
      "description": "韓式泡菜、石鍋拌飯與辣醬。",
      "hours": "週一～週日 11:00–21:00",
      "address": "校園南門餐飲區 B06",
      "phone": "",
      "menu": [
        {
          "name": "韓式石鍋拌飯",
          "price": 150
        },
        {
          "name": "泡菜豬肉鍋",
          "price": 160
        },
        {
          "name": "韓式煎餅",
          "price": 90
        },
        {
          "name": "海帶湯",
          "price": 30
        }
      ]
    },
    {
      "id": "R006",
      "name": "綠盒健康餐",
      "category": "健康餐",
      "taste": "清淡",
      "description": "舒肥雞胸與繽紛時蔬，口味清爽。",
      "hours": "週一～週五 11:00–19:00",
      "address": "校園美食街 C02",
      "phone": "",
      "menu": [
        {
          "name": "舒肥雞胸餐盒",
          "price": 125
        },
        {
          "name": "烤鮭魚餐盒",
          "price": 160
        },
        {
          "name": "溏心蛋",
          "price": 25
        },
        {
          "name": "無糖豆漿",
          "price": 30
        }
      ]
    }
  ],
  "reviewers": {
    "校園美食王": {
      "likes": 98,
      "views": 930
    },
    "阿哲吃什麼": {
      "likes": 76,
      "views": 820
    },
    "便當觀察員": {
      "likes": 63,
      "views": 730
    },
    "吃貨小米": {
      "likes": 45,
      "views": 650
    },
    "魚丸控": {
      "likes": 30,
      "views": 340
    },
    "小明": {
      "likes": 12,
      "views": 170
    },
    "安安": {
      "likes": 17,
      "views": 200
    },
    "同學甲": {
      "likes": 3,
      "views": 45
    },
    "吃飯睡覺": {
      "likes": 8,
      "views": 150
    },
    "小蔡": {
      "likes": 25,
      "views": 280
    }
  },
  "reviews": [
    {
      "id": 1,
      "store_id": "R001",
      "nickname": "校園美食王",
      "rating": 5,
      "comment": "雞腿皮脆肉嫩，配菜很新鮮。",
      "date": "2026-11-09T12:15:00+08:00",
      "price": 80,
      "items": "招牌雞腿飯"
    },
    {
      "id": 2,
      "store_id": "R001",
      "nickname": "小明",
      "rating": 4,
      "comment": "飯量滿多的，很適合中午吃。",
      "date": "2026-11-11T18:40:00+08:00",
      "price": 95,
      "items": "滷肉飯"
    },
    {
      "id": 3,
      "store_id": "R001",
      "nickname": "同學甲",
      "rating": 3,
      "comment": "今天稍微偏鹹。",
      "date": "2026-11-14T13:20:00+08:00",
      "price": 105,
      "items": "荷包蛋"
    },
    {
      "id": 4,
      "store_id": "R001",
      "nickname": "便當觀察員",
      "rating": 5,
      "comment": "以這個價格來說很划算。",
      "date": "2026-11-18T12:33:00+08:00",
      "price": 100,
      "items": "燙青菜"
    },
    {
      "id": 5,
      "store_id": "R001",
      "nickname": "吃貨小米",
      "rating": 4,
      "comment": "味道不錯，尖峰時段需要排隊。",
      "date": "2026-11-21T19:20:00+08:00",
      "price": 90,
      "items": "招牌雞腿飯"
    },
    {
      "id": 6,
      "store_id": "R001",
      "nickname": "阿哲吃什麼",
      "rating": 5,
      "comment": "雞腿有醃入味，推薦！",
      "date": "2026-11-24T12:41:00+08:00",
      "price": 110,
      "items": "滷肉飯"
    },
    {
      "id": 7,
      "store_id": "R002",
      "nickname": "魚丸控",
      "rating": 4,
      "comment": "湯頭清爽，蛤蜊不少。",
      "date": "2026-11-09T12:15:00+08:00",
      "price": 85,
      "items": "鍋燒冬粉"
    },
    {
      "id": 8,
      "store_id": "R002",
      "nickname": "阿哲吃什麼",
      "rating": 5,
      "comment": "海鮮鍋燒鮮味很足。",
      "date": "2026-11-11T18:40:00+08:00",
      "price": 95,
      "items": "加蛋"
    },
    {
      "id": 9,
      "store_id": "R002",
      "nickname": "安安",
      "rating": 3,
      "comment": "麵稍微有點軟。",
      "date": "2026-11-14T13:20:00+08:00",
      "price": 90,
      "items": "海鮮鍋燒意麵"
    },
    {
      "id": 10,
      "store_id": "R002",
      "nickname": "同學甲",
      "rating": 4,
      "comment": "份量剛好。",
      "date": "2026-11-18T12:33:00+08:00",
      "price": 80,
      "items": "蛤蜊烏龍麵"
    },
    {
      "id": 11,
      "store_id": "R002",
      "nickname": "吃飯睡覺",
      "rating": 4,
      "comment": "冬天喝湯很舒服。",
      "date": "2026-11-21T19:20:00+08:00",
      "price": 100,
      "items": "鍋燒冬粉"
    },
    {
      "id": 12,
      "store_id": "R002",
      "nickname": "校園美食王",
      "rating": 5,
      "comment": "清淡派很值得試。",
      "date": "2026-11-24T12:41:00+08:00",
      "price": 70,
      "items": "加蛋"
    },
    {
      "id": 13,
      "store_id": "R003",
      "nickname": "阿哲吃什麼",
      "rating": 5,
      "comment": "咖哩濃度剛好，豬排很脆。",
      "date": "2026-11-09T12:15:00+08:00",
      "price": 140,
      "items": "豬排咖哩飯"
    },
    {
      "id": 14,
      "store_id": "R003",
      "nickname": "校園美食王",
      "rating": 5,
      "comment": "我會回訪的日式咖哩。",
      "date": "2026-11-11T18:40:00+08:00",
      "price": 135,
      "items": "雞肉咖哩飯"
    },
    {
      "id": 15,
      "store_id": "R003",
      "nickname": "小蔡",
      "rating": 4,
      "comment": "醬好吃，不過等了有點久。",
      "date": "2026-11-14T13:20:00+08:00",
      "price": 125,
      "items": "可樂餅"
    },
    {
      "id": 16,
      "store_id": "R003",
      "nickname": "便當觀察員",
      "rating": 5,
      "comment": "飯與咖哩比例不錯。",
      "date": "2026-11-18T12:33:00+08:00",
      "price": 145,
      "items": "紅茶"
    },
    {
      "id": 17,
      "store_id": "R003",
      "nickname": "同學甲",
      "rating": 4,
      "comment": "價位稍高，但值得吃。",
      "date": "2026-11-21T19:20:00+08:00",
      "price": 115,
      "items": "豬排咖哩飯"
    },
    {
      "id": 18,
      "store_id": "R003",
      "nickname": "吃貨小米",
      "rating": 5,
      "comment": "喜歡咖哩的香氣。",
      "date": "2026-11-24T12:41:00+08:00",
      "price": 130,
      "items": "雞肉咖哩飯"
    },
    {
      "id": 19,
      "store_id": "R004",
      "nickname": "安安",
      "rating": 4,
      "comment": "蛋餅酥脆好吃。",
      "date": "2026-11-09T12:15:00+08:00",
      "price": 65,
      "items": "培根吐司"
    },
    {
      "id": 20,
      "store_id": "R004",
      "nickname": "同學甲",
      "rating": 3,
      "comment": "奶茶有點甜。",
      "date": "2026-11-11T18:40:00+08:00",
      "price": 55,
      "items": "奶茶"
    },
    {
      "id": 21,
      "store_id": "R004",
      "nickname": "小明",
      "rating": 4,
      "comment": "很快速，不用等太久。",
      "date": "2026-11-14T13:20:00+08:00",
      "price": 75,
      "items": "原味蛋餅"
    },
    {
      "id": 22,
      "store_id": "R004",
      "nickname": "吃貨小米",
      "rating": 5,
      "comment": "早餐選擇很多。",
      "date": "2026-11-18T12:33:00+08:00",
      "price": 45,
      "items": "起司蛋餅"
    },
    {
      "id": 23,
      "store_id": "R004",
      "nickname": "小蔡",
      "rating": 4,
      "comment": "價格合理。",
      "date": "2026-11-21T19:20:00+08:00",
      "price": 60,
      "items": "培根吐司"
    },
    {
      "id": 24,
      "store_id": "R004",
      "nickname": "吃飯睡覺",
      "rating": 4,
      "comment": "適合趕上課。",
      "date": "2026-11-24T12:41:00+08:00",
      "price": 70,
      "items": "奶茶"
    },
    {
      "id": 25,
      "store_id": "R005",
      "nickname": "校園美食王",
      "rating": 5,
      "comment": "泡菜很香，石鍋有鍋巴。",
      "date": "2026-11-09T12:15:00+08:00",
      "price": 145,
      "items": "韓式石鍋拌飯"
    },
    {
      "id": 26,
      "store_id": "R005",
      "nickname": "阿哲吃什麼",
      "rating": 4,
      "comment": "辣度適中。",
      "date": "2026-11-11T18:40:00+08:00",
      "price": 165,
      "items": "泡菜豬肉鍋"
    },
    {
      "id": 27,
      "store_id": "R005",
      "nickname": "吃貨小米",
      "rating": 5,
      "comment": "會想一直吃的拌飯。",
      "date": "2026-11-14T13:20:00+08:00",
      "price": 135,
      "items": "韓式煎餅"
    },
    {
      "id": 28,
      "store_id": "R005",
      "nickname": "安安",
      "rating": 3,
      "comment": "對我來說有點太辣。",
      "date": "2026-11-18T12:33:00+08:00",
      "price": 150,
      "items": "海帶湯"
    },
    {
      "id": 29,
      "store_id": "R005",
      "nickname": "便當觀察員",
      "rating": 5,
      "comment": "食材新鮮。",
      "date": "2026-11-21T19:20:00+08:00",
      "price": 160,
      "items": "韓式石鍋拌飯"
    },
    {
      "id": 30,
      "store_id": "R005",
      "nickname": "小明",
      "rating": 4,
      "comment": "份量剛好。",
      "date": "2026-11-24T12:41:00+08:00",
      "price": 155,
      "items": "泡菜豬肉鍋"
    },
    {
      "id": 31,
      "store_id": "R006",
      "nickname": "便當觀察員",
      "rating": 5,
      "comment": "營養均衡，雞胸不柴。",
      "date": "2026-11-09T12:15:00+08:00",
      "price": 135,
      "items": "溏心蛋"
    },
    {
      "id": 32,
      "store_id": "R006",
      "nickname": "小明",
      "rating": 4,
      "comment": "菜很多且不油。",
      "date": "2026-11-11T18:40:00+08:00",
      "price": 105,
      "items": "無糖豆漿"
    },
    {
      "id": 33,
      "store_id": "R006",
      "nickname": "校園美食王",
      "rating": 5,
      "comment": "很適合想吃清爽的人。",
      "date": "2026-11-14T13:20:00+08:00",
      "price": 120,
      "items": "舒肥雞胸餐盒"
    },
    {
      "id": 34,
      "store_id": "R006",
      "nickname": "魚丸控",
      "rating": 4,
      "comment": "南瓜好吃。",
      "date": "2026-11-18T12:33:00+08:00",
      "price": 130,
      "items": "烤鮭魚餐盒"
    },
    {
      "id": 35,
      "store_id": "R006",
      "nickname": "吃飯睡覺",
      "rating": 4,
      "comment": "建議加一點胡椒。",
      "date": "2026-11-21T19:20:00+08:00",
      "price": 125,
      "items": "溏心蛋"
    },
    {
      "id": 36,
      "store_id": "R006",
      "nickname": "同學甲",
      "rating": 4,
      "comment": "整體滿意。",
      "date": "2026-11-24T12:41:00+08:00",
      "price": 115,
      "items": "無糖豆漿"
    }
  ]
};
