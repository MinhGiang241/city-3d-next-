export type LightingMode = "sunset" | "day" | "night";

export interface DioramaSpot {
  id: string;
  name: string;
  shortName: string;
  tag: string;
  color: string;
  cameraPosition: [number, number, number];
  target: [number, number, number];
  description: string;
  details: string[];
}

export const DIORAMA_SPOTS: DioramaSpot[] = [
  {
    id: "overview",
    name: "Toàn cảnh Sa bàn Nam Định",
    shortName: "Toàn cảnh",
    tag: "Isometric View",
    color: "#f59e0b",
    cameraPosition: [41, 34, 41],
    target: [0, 0.3, 0.2],
    description:
      "Phối cảnh 3D Isometric cắt lớp địa tầng tái hiện trung tâm Thành phố Nam Định: Cột cờ Kỳ đài, Hồ Vị Xuyên, Đền Trần, Phố cổ và Cầu Đò Quan bắc qua Sông Đào.",
    details: [
      "Địa tầng cắt lớp nổi khối",
      "Nước Sông Đào & Hồ Vị Xuyên trong suốt",
      "Cờ bay & giao thông chuyển động mượt",
    ],
  },
  {
    id: "cot-co",
    name: "Cột cờ Nam Định (Kỳ đài)",
    shortName: "Cột cờ",
    tag: "Di tích lịch sử",
    color: "#ef4444",
    cameraPosition: [4.8, 12.2, 5.2],
    target: [-6.65, 3.8, -6.65],
    description:
      "Kỳ đài gạch cổ 3 tầng đế giật cấp với 4 lối cầu thang gạch đối xứng, cửa vòm đá, thân tháp bát giác, vọng lâu mái ngói và lá cờ đỏ sao vàng tung bay.",
    details: ["3 tầng bệ gạch cổ", "Thân tháp bát giác & vọng lâu", "Quảng trường cây xanh"],
  },
  {
    id: "den-tran",
    name: "Khu di tích Đền Trần",
    shortName: "Đền Trần",
    tag: "Di tích quốc gia",
    color: "#f97316",
    cameraPosition: [3.2, 8.2, 16.5],
    target: [-5.95, 1.0, 7.65],
    description:
      "Quần thể kiến trúc truyền thống ven hồ với Cổng Tam Quan ba cửa vòm, sân gạch đèn lồng ấm áp, lư hương đá và chính điện mái đao cong hai tầng.",
    details: ["Cổng Tam Quan ba cửa", "Chính điện mái đao cong", "Tả vu, Hữu vu & đèn lồng"],
  },
  {
    id: "ho-vi-xuyen",
    name: "Hồ Vị Xuyên",
    shortName: "Hồ Vị Xuyên",
    tag: "Cảnh quan trung tâm",
    color: "#14b8a6",
    cameraPosition: [10.5, 11.2, 14.5],
    target: [-1.4, 0.2, 4.4],
    description:
      "Mặt hồ xanh ngọc uốn lượn ôm lấy khu di tích Đền Trần, bao quanh bởi kè đá, trụ lan can, ghế gỗ công viên, cây hoa bằng lăng và đường dạo bộ.",
    details: ["Đường dạo bộ lát đá", "Hàng cây hoa & ghế gỗ", "Mặt nước gợn sóng thực"],
  },
  {
    id: "cau-do-quan",
    name: "Cầu Đò Quan & Sông Đào",
    shortName: "Cầu Đò Quan",
    tag: "Hạ tầng giao thông",
    color: "#38bdf8",
    cameraPosition: [18.5, 9.2, 11.5],
    target: [8.05, 0.4, 0.6],
    description:
      "Cây cầu vòm đôi màu trắng thanh thoát bắc qua dòng Sông Đào trong xanh có mặt cắt đáy sông uốn cong, kết nối phố cổ với bờ nam thành phố.",
    details: ["Kết cấu vòm đôi 2 nhịp trắng", "Mặt cắt đáy Sông Đào", "Bậc đá ven sông & xe qua cầu"],
  },
  {
    id: "pho-co",
    name: "Phố cổ Nam Định",
    shortName: "Phố cổ",
    tag: "Kiến trúc đô thị",
    color: "#eab308",
    cameraPosition: [11.5, 9.8, 6.2],
    target: [2.0, 1.2, -5.6],
    description:
      "Khu nhà ống phố cổ tường vàng kem, cửa chớp xanh, mái hiên vải, ban công sắt và mái ngói đỏ hai dốc với tường hồi giật cấp quanh góc ngã tư sầm uất.",
    details: ["Nhà phố mái ngói hai dốc", "Căn góc vàng đặc trưng", "Mái hiên & cửa chớp cổ"],
  },
];
