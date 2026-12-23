/* =====================================================================
   ALDERMERE — dữ liệu dùng chung cho mọi trang và mọi luồng (không có máy chủ).
   Aldermere là trường hư cấu: cơ sở, học phí, tin bài, vị trí tuyển dụng
   đều là dữ liệu minh họa. Các mốc thời gian được tính theo ngày xem để
   bản demo không bao giờ quá hạn.
   ===================================================================== */
(function () {
  const now = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const inDays = (n) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  /* Năm học bắt đầu tháng 8. */
  const startYear = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const nextAugust = now.getMonth() >= 7 ? now.getFullYear() + 1 : now.getFullYear();
  const nextJanuary = now.getFullYear() + 1;
  const nextMarch31 = iso(now) <= `${now.getFullYear()}-03-10` ? `${now.getFullYear()}-03-31` : `${now.getFullYear() + 1}-03-31`;
  const photo = (id) => `https://images.unsplash.com/photo-${id}?w=1200&h=750&fit=crop&auto=format&q=75`;

  const campuses = [
    { id: "thao-dien", name: "Thảo Điền", district: "TP. Thủ Đức", districtKey: "thu-duc", address: "Số 1 đường Bến Hồ, Thảo Điền, TP. Thủ Đức", phone: "028 0000 0101", levels: ["mam-non", "tieu-hoc", "thcs", "thpt"], programmes: ["heritage", "horizon", "global"], ages: "2–18 tuổi", area: "4,2 ha", tagline: "Khu học xá chính, bên bờ sông.", highlight: "Khu học xá chính với thư viện hai tầng, nhà hát 420 chỗ và sân cỏ nhìn ra sông.", facilities: ["Thư viện hai tầng", "Nhà hát 420 chỗ", "Hồ bơi 25 m", "Sân cỏ tự nhiên", "Sáu phòng thí nghiệm"], tourDays: [1, 2, 3, 4, 5, 6], photo: "1562774053-701939374585", alt: "Tòa nhà chính bằng gạch và đá sau thảm cỏ rộng" },
    { id: "nam-sai-gon", name: "Nam Sài Gòn", district: "Quận 7", districtKey: "quan-7", address: "Số 20 đường Cầu Trăng, Tân Phú, Quận 7", phone: "028 0000 0102", levels: ["mam-non", "tieu-hoc", "thcs", "thpt"], programmes: ["heritage", "horizon", "global"], ages: "2–18 tuổi", area: "3,1 ha", tagline: "Khoa học và thể thao dưới một mái nhà.", highlight: "Khu khoa học, xưởng chế tạo và nhà thi đấu nằm quanh một sân trong rợp bóng cây.", facilities: ["Khu khoa học", "Xưởng chế tạo", "Nhà thi đấu", "Hồ bơi", "Vườn sinh học"], tourDays: [1, 2, 3, 4, 5, 6], photo: "1576495199011-eb94736d05d6", alt: "Khối nhà kính hiện đại cạnh lối đi qua thảm cỏ" },
    { id: "vuon-xanh", name: "Vườn Xanh", district: "Gò Vấp", districtKey: "go-vap", address: "Số 8 đường Hàng Sao, Phường 5, Gò Vấp", phone: "028 0000 0103", levels: ["mam-non", "tieu-hoc"], programmes: ["heritage", "horizon", "global"], ages: "2–11 tuổi", area: "1,4 ha", tagline: "Dành riêng cho những năm đầu đời.", highlight: "Khu học xá thấp tầng cho Mầm non và Tiểu học, mỗi lớp mở thẳng ra vườn.", facilities: ["Vườn học tập", "Bếp trẻ em", "Phòng âm nhạc", "Thư viện tranh"], tourDays: [1, 2, 3, 4, 5], photo: "1564981797816-1043664bf78d", alt: "Thư viện tường kính cao nhìn ra vườn cây" },
    { id: "ba-son", name: "Ba Son", district: "Quận 1", districtKey: "quan-1", address: "Số 12 đường Xưởng Cũ, Bến Nghé, Quận 1", phone: "028 0000 0104", levels: ["thcs", "thpt"], programmes: ["heritage", "horizon", "global"], ages: "11–18 tuổi", area: "0,9 ha", tagline: "Bậc trung học giữa lòng thành phố.", highlight: "Khu trung học trong một tòa nhà gạch cải tạo, gần bảo tàng, nhà hát và văn phòng cố vấn đại học.", facilities: ["Văn phòng cố vấn đại học", "Phòng nghiên cứu", "Hội trường tranh biện", "Phòng thu"], tourDays: [2, 4, 6], photo: "1592280771190-3e2e4d571952", alt: "Tòa nhà gạch đỏ dài với sảnh kính" },
  ];

  const programmes = [
    { id: "heritage", code: "Heritage", name: "Song ngữ nền tảng", short: "Chương trình Việt Nam, tiếng Anh tăng cường", english: 35, summary: "Giữ trọn chương trình Việt Nam và nâng tiếng Anh lên mức học thuật.", fit: "Gia đình muốn con vững tiếng Việt, học đủ chương trình quốc gia và dùng tiếng Anh tự tin.", outcome: "Bằng tốt nghiệp THPT quốc gia và chứng chỉ tiếng Anh học thuật", levels: ["mam-non", "tieu-hoc", "thcs", "thpt"] },
    { id: "horizon", code: "Horizon", name: "Song ngữ quốc tế", short: "Hai chương trình, học song song", english: 55, summary: "Học song song hai chương trình, với Toán, Khoa học và Tiếng Anh theo khung quốc tế.", fit: "Gia đình muốn giữ cả hai cánh cửa: đại học trong nước và đại học quốc tế.", outcome: "Bằng THPT quốc gia và chứng chỉ trung học quốc tế", levels: ["mam-non", "tieu-hoc", "thcs", "thpt"] },
    { id: "global", code: "Global", name: "Quốc tế toàn phần", short: "Dạy bằng tiếng Anh, bắt đầu từ Lớp 1", english: 80, summary: "Các môn học bằng tiếng Anh theo khung quốc tế, giữ các giờ Tiếng Việt và Việt Nam học.", fit: "Gia đình định hướng đại học quốc tế từ sớm và muốn con học hầu hết các môn bằng tiếng Anh.", outcome: "Bằng tú tài quốc tế hoặc A Level", levels: ["tieu-hoc", "thcs", "thpt"] },
  ];

  const grades = [
    { id: "k1", label: "Mầm non K1 (3 tuổi)", band: "mam-non", level: "mam-non" },
    { id: "k2", label: "Mầm non K2 (4 tuổi)", band: "mam-non", level: "mam-non" },
    { id: "k3", label: "Mầm non K3 (5 tuổi)", band: "mam-non", level: "mam-non" },
    ...[1, 2, 3, 4, 5].map((n) => ({ id: `g${n}`, label: `Lớp ${n}`, band: "1-5", level: "tieu-hoc" })),
    ...[6, 7, 8].map((n) => ({ id: `g${n}`, label: `Lớp ${n}`, band: "6-8", level: "thcs" })),
    { id: "g9", label: "Lớp 9", band: "9-12", level: "thcs" },
    ...[10, 11, 12].map((n) => ({ id: `g${n}`, label: `Lớp ${n}`, band: "9-12", level: "thpt" })),
  ];

  const tuition = {
    schoolYear: `${startYear}–${startYear + 1}`,
    bands: [
      { id: "mam-non", label: "Mầm non", base: 320000000 },
      { id: "1-5", label: "Lớp 1–5", base: 420000000 },
      { id: "6-8", label: "Lớp 6–8", base: 520000000 },
      { id: "9-12", label: "Lớp 9–12", base: 620000000 },
    ],
    programmeFactor: { heritage: 1, horizon: 1.16, global: 1.35 },
    campusOffset: { "thao-dien": 20000000, "nam-sai-gon": 15000000, "vuon-xanh": 0, "ba-son": 10000000 },
    plans: [
      { id: "one", label: "1 lần / năm", installments: 1, factor: 0.97, note: "Giảm 3% khi thanh toán một lần" },
      { id: "two", label: "2 lần / năm", installments: 2, factor: 1, note: "Chia theo học kỳ" },
      { id: "four", label: "4 lần / năm", installments: 4, factor: 1.03, note: "Phụ thu 3% khi chia theo quý" },
    ],
    applicationFee: 2000000,
    reservationFee: 20000000,
    siblingDiscount: { none: 0, one: 0.05, two: 0.1 },
    extras: [
      { id: "meal", label: "Bữa ăn bán trú", amount: 18000000 },
      { id: "bus", label: "Xe đưa rước (tuyến trung bình)", amount: 22000000 },
    ],
  };

  const terms = [
    [`${nextJanuary}-01`, `Học kỳ 2, tháng 01/${nextJanuary}`],
    [`${nextAugust}-08`, `Năm học ${nextAugust}–${nextAugust + 1}, tháng 08/${nextAugust}`],
    ["asap", "Sớm nhất khi có chỗ"],
  ];

  const tours = {
    slots: ["08:30", "10:00", "14:00", "15:30"],
    daysAhead: 14,
    capacityNote: "Mỗi khung giờ đón tối đa 4 gia đình.",
    takenPattern: [
      { campus: "thao-dien", weekday: 2, slot: "08:30" },
      { campus: "thao-dien", weekday: 4, slot: "10:00" },
      { campus: "nam-sai-gon", weekday: 1, slot: "10:00" },
      { campus: "nam-sai-gon", weekday: 3, slot: "14:00" },
      { campus: "nam-sai-gon", weekday: 5, slot: "08:30" },
      { campus: "vuon-xanh", weekday: 2, slot: "15:30" },
      { campus: "ba-son", weekday: 4, slot: "14:00" },
    ],
    fullyBookedOffset: 3,
  };

  const events = [
    { date: inDays(9), title: "Ngày hội tham quan", place: "Cơ sở Thảo Điền", time: "09:00", href: "dat-lich-tham-quan/?campus=thao-dien" },
    { date: inDays(16), title: "Tọa đàm chọn lộ trình", place: "Trực tuyến", time: "19:30", href: "tuyen-sinh/?intent=inquire#dang-ky" },
    { date: inDays(24), title: "Hòa nhạc mùa của học sinh", place: "Nhà hát Thảo Điền", time: "18:00", href: "doi-song/#nghe-thuat" },
    { date: inDays(33), title: "Buổi sáng ở Mầm non", place: "Cơ sở Vườn Xanh", time: "08:30", href: "dat-lich-tham-quan/?campus=vuon-xanh" },
  ];

  const news = {
    categories: ["Học thuật", "Sự kiện", "Cộng đồng", "Phụ huynh", "Thể thao"],
    articles: [
      { slug: "thu-vien-mo-cua-buoi-toi", cat: "Cộng đồng", date: inDays(-6), author: "Ban Truyền thông", title: "Thư viện Thảo Điền mở cửa buổi tối cho gia đình", excerpt: "Từ thứ Hai đến thứ Năm, phụ huynh có thể cùng con đọc sách tại thư viện đến 20:00.", img: photo("1481627834876-b7833e8f5570"), body: ["Thư viện hai tầng ở Thảo Điền kéo dài giờ mở cửa đến 20:00 từ thứ Hai đến thứ Năm.", "Mỗi tối có một thủ thư trực và một góc đọc yên tĩnh dành riêng cho gia đình có con nhỏ.", "Phụ huynh dùng thẻ đón con để vào cửa, không cần đăng ký trước."] },
      { slug: "robot-tuoi-vuon", cat: "Học thuật", date: inDays(-14), author: "Khoa Khoa học", title: "Robot tưới vườn của học sinh Lớp 8 bắt đầu chạy thật", excerpt: "Dự án học kỳ của ba nhóm học sinh được lắp ngay tại vườn sinh học Nam Sài Gòn.", img: photo("1532094349884-543bc11b234d"), body: ["Ba nhóm Lớp 8 thiết kế robot đo độ ẩm đất và tưới theo nhu cầu của từng luống cây.", "Sau hai lần thử không thành, nhóm thắng chọn cách đơn giản hơn: ít cảm biến, dễ sửa.", "Robot sẽ chạy đến hết học kỳ, và số liệu được dùng cho bài thực hành Toán thống kê."] },
      { slug: "dem-nhac-mua-dong", cat: "Sự kiện", date: inDays(-21), author: "Khoa Nghệ thuật", title: "Đêm nhạc mùa đông: 64 học sinh, một chương trình tự biên tập", excerpt: "Học sinh Lớp 9 đến Lớp 12 tự chọn bài, viết lời dẫn và điều phối sân khấu.", img: photo("1507838153414-b4b713384a76"), body: ["Đêm nhạc năm nay do học sinh tự biên tập, từ danh sách bài đến ánh sáng.", "Dàn hợp xướng Tiểu học mở màn, dàn dây Trung học khép lại chương trình.", "Bản ghi âm sẽ được chia sẻ với gia đình có con tham gia."] },
      { slug: "hoi-boi-mua-thu", cat: "Thể thao", date: inDays(-30), author: "Khoa Thể chất", title: "Hội bơi giữa các cơ sở: tính điểm theo tiến bộ", excerpt: "Mỗi học sinh so với chính mình của học kỳ trước, thay vì chỉ so với người về nhất.", img: photo("1519315901367-f34ff9154487"), body: ["Hội bơi năm nay cộng điểm cho mức cải thiện thời gian của từng em.", "Cách tính này giúp học sinh mới tập bơi có lý do để tham gia.", "Khoa Thể chất sẽ áp dụng cách tính tương tự cho giải chạy vào học kỳ sau."] },
      { slug: "chon-lo-trinh-lop-1", cat: "Phụ huynh", date: inDays(-38), author: "Phòng Tuyển sinh", title: "Chọn lộ trình cho con vào Lớp 1: năm câu hỏi nên bắt đầu", excerpt: "Phòng Tuyển sinh tổng hợp những câu hỏi giúp gia đình phân biệt Heritage, Horizon và Global.", img: photo("1503676260728-1c00da094a0b"), body: ["Câu hỏi đầu tiên không phải là con giỏi tiếng Anh đến đâu, mà là gia đình muốn con học đại học ở đâu.", "Câu tiếp theo là con dùng ngôn ngữ nào khi kể chuyện, khi đùa và khi buồn.", "Phòng Tuyển sinh khuyên gia đình dự giờ một buổi ở cả hai lộ trình trước khi quyết định."] },
      { slug: "tuan-le-viet-nam-hoc", cat: "Học thuật", date: inDays(-47), author: "Khoa Việt Nam học", title: "Tuần lễ Việt Nam học: bản đồ khu phố do học sinh vẽ", excerpt: "Học sinh Lớp 5 phỏng vấn hàng xóm và vẽ lại lịch sử con đường quanh trường.", img: photo("1521587760476-6c12a4b040da"), body: ["Mỗi nhóm nhận một con đường và gặp ít nhất ba người đã sống ở đó trên mười năm.", "Bản đồ hoàn chỉnh dài bốn mét, hiện treo ở sảnh thư viện.", "Đây là một phần của môn Việt Nam học, bắt buộc ở cả ba lộ trình."] },
      { slug: "le-tot-nghiep", cat: "Sự kiện", date: inDays(-160), author: "Ban Truyền thông", title: "Lễ tốt nghiệp: lời chào của lớp lớn cho lớp nhỏ", excerpt: "Theo truyền thống, mỗi học sinh Lớp 12 trao một cuốn sách cho một em Lớp 1.", img: photo("1541339907198-e08756dedf3f"), body: ["Mỗi học sinh Lớp 12 chọn một cuốn sách đã thay đổi cách mình nghĩ, viết lời đề tặng rồi trao cho một em Lớp 1.", "Các em Lớp 1 giữ cuốn sách đó đến ngày tốt nghiệp của chính mình.", "Truyền thống này bắt đầu từ khóa tốt nghiệp đầu tiên."] },
      { slug: "lop-hoc-khong-chuong", cat: "Học thuật", date: inDays(-175), author: "Phòng Học thuật", title: "Một học kỳ không chuông báo tiết", excerpt: "Trung học Ba Son thử bỏ chuông và ghép tiết dài hơn. Đây là điều giáo viên ghi lại.", img: photo("1580582932707-520aed937b7b"), body: ["Tiết học dài 80 phút giúp lớp có thời gian cho thảo luận và thí nghiệm.", "Khó khăn lớn nhất là giờ nghỉ của các khối bị lệch nhau trong hai tuần đầu.", "Phòng Học thuật giữ cách làm này cho khối 10 đến 12 và tiếp tục theo dõi ở khối 6 đến 9."] },
    ],
  };

  const scholarships = [
    { id: "xuat-sac", name: "Học bổng Aldermere Scholar", short: "Aldermere Scholar", minGrade: 1, maxGrade: 11, minScore: 8.5, needs: "achievement", value: "Tối đa 50% học phí năm học", deadline: nextMarch31, summary: "Dành cho học sinh có kết quả học tập nổi bật và ít nhất một thành tích học thuật hoặc năng khiếu." },
    { id: "kien-tao", name: "Học bổng Người Mở Đường", short: "Người Mở Đường", minGrade: 6, maxGrade: 11, minScore: 7.0, needs: "community", value: "Tối đa 30% học phí năm học", deadline: nextMarch31, summary: "Dành cho học sinh đã khởi xướng hoặc dẫn dắt một dự án có ích cho cộng đồng." },
  ];

  const jobs = [
    { id: "gv-tieu-hoc", title: "Giáo viên Tiểu học, lộ trình Horizon", dept: "teaching", deptLabel: "Giảng dạy", campus: "Nam Sài Gòn", type: "Toàn thời gian", posted: inDays(-20), deadline: inDays(35), summary: "Dạy Toán, Khoa học và Tiếng Anh cho một lớp tối đa 18 học sinh Lớp 1–5.", duties: ["Lập kế hoạch bài dạy theo khung quốc tế", "Theo dõi tiến bộ và trao đổi định kỳ với phụ huynh", "Phối hợp với giáo viên Việt Nam trong lớp song ngữ"], requirements: ["Bằng Cử nhân Sư phạm hoặc tương đương", "Tối thiểu 2 năm kinh nghiệm giảng dạy", "Tiếng Anh ở mức học thuật"] },
    { id: "gv-toan-thcs", title: "Giáo viên Toán Trung học", dept: "teaching", deptLabel: "Giảng dạy", campus: "Ba Son", type: "Toàn thời gian", posted: inDays(-26), deadline: inDays(28), summary: "Dạy Toán bằng tiếng Anh cho học sinh Lớp 6–10, gồm nhóm chuẩn bị A Level.", duties: ["Giảng dạy và ra đề đánh giá", "Bồi dưỡng nhóm Toán nâng cao", "Tham gia sinh hoạt chuyên môn liên cơ sở"], requirements: ["Bằng Cử nhân Toán hoặc Sư phạm Toán", "Kinh nghiệm A Level là lợi thế", "Giao tiếp tiếng Anh tốt"] },
    { id: "gv-mam-non", title: "Giáo viên Mầm non song ngữ", dept: "teaching", deptLabel: "Giảng dạy", campus: "Vườn Xanh", type: "Toàn thời gian", posted: inDays(-12), deadline: inDays(42), summary: "Đồng hành cùng trẻ 3–5 tuổi trong môi trường song ngữ, học qua chơi.", duties: ["Tổ chức hoạt động học qua chơi", "Quan sát và ghi nhận sự phát triển của trẻ", "Viết nhật ký lớp học cho phụ huynh"], requirements: ["Bằng Cao đẳng hoặc Đại học Sư phạm Mầm non", "Kiên nhẫn, yêu trẻ", "Tiếng Anh giao tiếp"] },
    { id: "giam-sat-ho-boi", title: "Nhân viên cứu hộ hồ bơi", dept: "support", deptLabel: "Hỗ trợ", campus: "Thảo Điền", type: "Bán thời gian", posted: inDays(-18), deadline: inDays(21), summary: "Bảo đảm an toàn cho học sinh trong giờ học bơi và hoạt động dưới nước.", duties: ["Giám sát an toàn hồ bơi theo ca", "Kiểm tra thiết bị cứu hộ hằng ngày", "Phối hợp với giáo viên thể chất"], requirements: ["Chứng chỉ cứu hộ còn hiệu lực", "Sức khỏe tốt", "Ưu tiên có kinh nghiệm trong trường học"] },
    { id: "y-te-hoc-duong", title: "Điều dưỡng học đường", dept: "support", deptLabel: "Hỗ trợ", campus: "Vườn Xanh", type: "Toàn thời gian", posted: inDays(-15), deadline: inDays(30), summary: "Theo dõi sức khỏe, sơ cứu và hỗ trợ chăm sóc sức khỏe cho học sinh.", duties: ["Sơ cứu và xử lý tình huống ban đầu", "Quản lý hồ sơ sức khỏe học sinh", "Hướng dẫn thói quen sức khỏe theo lứa tuổi"], requirements: ["Bằng Điều dưỡng", "Chứng chỉ hành nghề", "Tối thiểu 1 năm kinh nghiệm"] },
    { id: "tts-tuyen-sinh", title: "Thực tập sinh Tuyển sinh", dept: "office", deptLabel: "Văn phòng", campus: "Nam Sài Gòn", type: "Thực tập", posted: inDays(-8), deadline: inDays(45), summary: "Hỗ trợ đón tiếp gia đình, chuẩn bị hồ sơ và tổ chức ngày hội tham quan.", duties: ["Đón tiếp và hướng dẫn gia đình tham quan", "Cập nhật hồ sơ dự tuyển", "Hỗ trợ tổ chức sự kiện"], requirements: ["Sinh viên năm 3 hoặc năm 4", "Giao tiếp tốt", "Thành thạo tin học văn phòng"] },
    { id: "chuyen-vien-noi-dung", title: "Chuyên viên Nội dung", dept: "office", deptLabel: "Văn phòng", campus: "Thảo Điền", type: "Toàn thời gian", posted: inDays(-22), deadline: inDays(24), summary: "Viết về đời sống học đường, sự kiện và tuyển sinh trên các kênh của trường.", duties: ["Viết và biên tập bài, kịch bản video", "Lên lịch nội dung", "Phối hợp với các cơ sở để thu thập câu chuyện"], requirements: ["Tối thiểu 2 năm kinh nghiệm nội dung", "Viết tiếng Việt chuẩn mực", "Đọc hiểu tiếng Anh tốt"] },
  ];

  const records = { applications: [], tours: [], scholarshipApps: [], jobApps: [], alumni: null, contacts: [], inquiries: [], savedPath: null, tuitionCalc: null, wizards: {} };

  window.SCHOOL_SEED = Object.freeze({ version: 2, campuses, programmes, grades, tuition, terms, tours, events, news, scholarships, jobs, records });

  const labels = { levels: { "mam-non": "Mầm non", "tieu-hoc": "Tiểu học", thcs: "THCS", thpt: "THPT" } };
  window.SCHOOL_DATA = {
    programmes, campuses, labels,
    programmeById: (id) => programmes.find((item) => item.id === id),
    campusById: (id) => campuses.find((item) => item.id === id),
    matchingCampuses: (level, programme) => campuses.filter((c) => c.levels.includes(level) && c.programmes.includes(programme)),
  };
})();
