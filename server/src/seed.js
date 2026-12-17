import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Category from './models/Category.js';
import Recipe from './models/Recipe.js';
import Review from './models/Review.js';
import Favorite from './models/Favorite.js';
import MealPlan from './models/MealPlan.js';
import { getMondayISO } from './utils/normalize.js';

const seed = async () => {
  await connectDB();

  console.log('Đang xóa dữ liệu mẫu cũ...');
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Recipe.deleteMany({}),
    Review.deleteMany({}),
    Favorite.deleteMany({}),
    MealPlan.deleteMany({}),
  ]);

  console.log('Tạo tài khoản mẫu...');
  const [admin, member1, member2] = await User.create([
    {
      name: 'Quản trị viên Bếp Việt',
      email: 'admin@recipebook.vn',
      password: 'Password@123',
      role: 'admin',
      avatar: '',
    },
    {
      name: 'Nguyễn Minh Anh',
      email: 'member@recipebook.vn',
      password: 'Password@123',
      role: 'member',
      avatar: '',
    },
    {
      name: 'Trần Hoàng Linh',
      email: 'linh@recipebook.vn',
      password: 'Password@123',
      role: 'member',
      avatar: '',
    },
  ]);

  console.log('Tạo danh mục loại món...');
  const categories = await Category.create([
    { name: 'Món chính', description: 'Các món mặn ăn kèm cơm hoặc bún cho bữa chính' },
    { name: 'Món canh & súp', description: 'Canh thanh mát và súp nóng hổi bổ dưỡng' },
    { name: 'Món xào & chiên', description: 'Món xào giòn ngon và món chiên vàng rụm nhanh gọn' },
    { name: 'Món gỏi & salad', description: 'Món trộn chua ngọt tươi mát, nhẹ bụng' },
    { name: 'Bữa sáng', description: 'Món nước, bánh mì và món ăn nhanh tràn đầy năng lượng' },
    { name: 'Tráng miệng', description: 'Chè, bánh và món ngọt dùng sau bữa ăn' },
  ]);

  const catMap = categories.reduce(
    (acc, cat) => ({ ...acc, [cat.slug]: cat._id }),
    {}
  );

  console.log('Tạo công thức nấu ăn...');
  const recipesData = [
    {
      title: 'Phở bò Hà Nội truyền thống',
      description:
        'Nước dùng trong ngọt ninh từ xương bò cùng quế, hồi, thảo quả thơm lừng, ăn kèm bánh phở mềm và thịt bò tái chín.',
      imageUrl: '/images/pho-bo.svg',
      category: catMap['bua-sang'],
      author: member1._id,
      prepTime: 30,
      cookTime: 180,
      servings: 4,
      difficulty: 'hard',
      status: 'approved',
      ingredients: [
        { name: 'Xương ống bò', quantity: 1000, unit: 'g', note: 'Chần sạch' },
        { name: 'Thịt bò thăn', quantity: 400, unit: 'g', note: 'Thái lát mỏng' },
        { name: 'Bánh phở tươi', quantity: 600, unit: 'g' },
        { name: 'Hành tây', quantity: 2, unit: 'củ', note: 'Nướng thơm' },
        { name: 'Gừng tươi', quantity: 1, unit: 'củ', note: 'Nướng thơm' },
        { name: 'Hành lá', quantity: 1, unit: 'bó' },
        { name: 'Nước mắm', quantity: 3, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Chần xương ống bò qua nước sôi có chút muối trong 5 phút rồi rửa lại cho sạch bọt bẩn.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Nướng chín thơm hành tây, gừng và rang nhẹ hoa hồi, quế, thảo quả.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Hầm xương với 3 lít nước ở lửa nhỏ trong 3 giờ, nêm nước mắm và gia vị vừa ăn.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 4,
          instruction: 'Chần bánh phở, xếp thịt bò và hành lá thái nhỏ lên tô rồi chan nước dùng sôi nóng.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Bún chả Hà Nội than hoa',
      description:
        'Thịt ba chỉ và chả băm ướp đậm đà nướng xém cạnh, dùng cùng nước mắm chua ngọt đu đủ xanh và rau sống tươi.',
      imageUrl: '/images/bun-cha.svg',
      category: catMap['mon-chinh'],
      author: member2._id,
      prepTime: 25,
      cookTime: 30,
      servings: 4,
      difficulty: 'medium',
      status: 'approved',
      ingredients: [
        { name: 'Thịt heo ba chỉ', quantity: 400, unit: 'g' },
        { name: 'Thịt heo xay', quantity: 300, unit: 'g' },
        { name: 'Bún tươi', quantity: 600, unit: 'g' },
        { name: 'Tỏi', quantity: 4, unit: 'tép' },
        { name: 'Hành tím', quantity: 3, unit: 'củ' },
        { name: 'Nước mắm', quantity: 4, unit: 'thìa canh' },
        { name: 'Đường', quantity: 3, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Ướp thịt ba chỉ thái mỏng và thịt xay với hành tím băm, tỏi, nước mắm, đường và chút tiêu trong 20 phút.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Nặn chả viên dẹt, kẹp vỉ nướng trên than hoa hoặc nồi chiên không dầu ở 190°C đến khi vàng thơm.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Pha nước chấm ấm theo tỉ lệ 1 nước mắm : 1 đường : 1 giấm : 4 nước lọc, thêm tỏi ớt băm.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Cơm tấm sườn bì chả',
      description:
        'Đĩa cơm tấm Sài Gòn đầy đủ với sườn cốt lết nướng mật ong mềm ngon, trứng ốp la béo ngậy và mỡ hành thơm.',
      imageUrl: '/images/com-tam.svg',
      category: catMap['mon-chinh'],
      author: member1._id,
      prepTime: 20,
      cookTime: 25,
      servings: 2,
      difficulty: 'medium',
      status: 'approved',
      ingredients: [
        { name: 'Sườn cốt lết heo', quantity: 400, unit: 'g' },
        { name: 'Gạo tấm', quantity: 300, unit: 'g' },
        { name: 'Trứng gà', quantity: 2, unit: 'quả' },
        { name: 'Cà chua', quantity: 1, unit: 'quả' },
        { name: 'Dưa leo', quantity: 1, unit: 'quả' },
        { name: 'Hành lá', quantity: 1, unit: 'bó' },
        { name: 'Tỏi', quantity: 3, unit: 'tép' },
        { name: 'Nước mắm', quantity: 2, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Đập dập nhẹ sườn, ướp với tỏi băm, nước mắm, mật ong và dầu hào khoảng 30 phút.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Nấu cơm tấm dẻo ráo; đồng thời nướng sườn chín vàng hai mặt.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Ốp la trứng, làm mỡ hành và bày ra đĩa cùng dưa leo, cà chua cắt lát.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Canh chua cá lóc miền Tây',
      description:
        'Vị chua dịu của me chín hòa cùng cà chua, dứa, đậu bắp và bạc hà, cá lóc chắc ngọt không tanh.',
      imageUrl: '/images/canh-chua.svg',
      category: catMap['mon-canh-sup'],
      author: member2._id,
      prepTime: 15,
      cookTime: 25,
      servings: 4,
      difficulty: 'easy',
      status: 'approved',
      ingredients: [
        { name: 'Cá lóc tươi', quantity: 500, unit: 'g' },
        { name: 'Cà chua', quantity: 2, unit: 'quả' },
        { name: 'Dứa', quantity: 200, unit: 'g' },
        { name: 'Đậu bắp', quantity: 150, unit: 'g' },
        { name: 'Me chua', quantity: 40, unit: 'g' },
        { name: 'Nước mắm', quantity: 2, unit: 'thìa canh' },
        { name: 'Đường', quantity: 1, unit: 'thìa canh' },
        { name: 'Hành lá', quantity: 1, unit: 'bó' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Làm sạch cá lóc bằng muối và chanh, cắt khúc vừa ăn. Sơ chế cà chua, dứa và đậu bắp.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Nấu nước me sôi, thả cá lóc vào nấu lửa vừa 10 phút rồi thêm dứa và cà chua.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Cho đậu bắp, nêm nước mắm, đường cân bằng chua ngọt, rắc hành lá và rau ngổ.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Thịt kho trứng cút nước dừa',
      description:
        'Thịt ba chỉ mềm tan, trứng cút thấm vị, nước kho màu cánh gián đẹp mắt đậm hương vị cơm nhà Việt Nam.',
      imageUrl: '/images/thit-kho.svg',
      category: catMap['mon-chinh'],
      author: member1._id,
      prepTime: 15,
      cookTime: 50,
      servings: 4,
      difficulty: 'easy',
      status: 'approved',
      ingredients: [
        { name: 'Thịt heo ba chỉ', quantity: 500, unit: 'g' },
        { name: 'Trứng cút', quantity: 12, unit: 'quả' },
        { name: 'Nước dừa tươi', quantity: 400, unit: 'ml' },
        { name: 'Hành tím', quantity: 2, unit: 'củ' },
        { name: 'Tỏi', quantity: 3, unit: 'tép' },
        { name: 'Nước mắm', quantity: 3, unit: 'thìa canh' },
        { name: 'Đường', quantity: 2, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Thịt ba chỉ cắt khối vuông 3cm, luộc sơ trứng cút rồi bóc vỏ.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Thắng đường thành màu cánh gián, xào săn thịt với hành tỏi băm và nước mắm.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Đổ nước dừa tươi ngập mặt thịt, kho lửa nhỏ 35 phút rồi cho trứng cút vào kho thêm 15 phút.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Gà xào sả ớt cay thơm',
      description:
        'Từng miếng thịt gà săn chắc quyện mùi sả ớt phi vàng thơm nức, cực kỳ đưa cơm trong ngày se lạnh.',
      imageUrl: '/images/ga-xa-ot.svg',
      category: catMap['mon-xao-chien'],
      author: member2._id,
      prepTime: 15,
      cookTime: 15,
      servings: 3,
      difficulty: 'easy',
      status: 'approved',
      ingredients: [
        { name: 'Thịt gà', quantity: 450, unit: 'g' },
        { name: 'Sả', quantity: 3, unit: 'nhánh' },
        { name: 'Ớt tươi', quantity: 2, unit: 'quả' },
        { name: 'Tỏi', quantity: 3, unit: 'tép' },
        { name: 'Hành lá', quantity: 1, unit: 'bó' },
        { name: 'Nước mắm', quantity: 2, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Chặt gà miếng vừa ăn, băm nhỏ sả, ớt và tỏi.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Phi thơm sả, tỏi, ớt rồi cho gà vào đảo lửa lớn đến khi săn vàng.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Nêm nước mắm, đảo thêm 5 phút cho thấm gia vị rồi rắc hành lá.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Trứng chiên cà chua hành lá',
      description:
        'Món ngon siêu tốc chỉ mất 10 phút với nguyên liệu sẵn có trong tủ lạnh, mềm xốp và chua nhẹ dễ ăn.',
      imageUrl: '/images/trung-ca-chua.svg',
      category: catMap['mon-xao-chien'],
      author: member1._id,
      prepTime: 5,
      cookTime: 8,
      servings: 2,
      difficulty: 'easy',
      status: 'approved',
      ingredients: [
        { name: 'Trứng gà', quantity: 3, unit: 'quả' },
        { name: 'Cà chua', quantity: 2, unit: 'quả' },
        { name: 'Hành lá', quantity: 1, unit: 'bó' },
        { name: 'Tỏi', quantity: 2, unit: 'tép' },
        { name: 'Nước mắm', quantity: 1, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Đánh tan trứng gà với chút nước mắm; cà chua thái hạt lựu, hành lá thái nhỏ.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Phi thơm tỏi, xào cà chua mềm ra nước sốt đỏ đẹp.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Đổ trứng vào đảo nhẹ lửa vừa đến khi chín mềm, rắc hành lá rồi tắt bếp.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Gỏi cuốn tôm thịt thanh mát',
      description:
        'Bánh tráng cuốn tôm đỏ au, thịt luộc, bún và rau sống tươi xanh, chấm tương đậu phộng béo bùi.',
      imageUrl: '/images/goi-cuon.svg',
      category: catMap['mon-goi-salad'],
      author: member2._id,
      prepTime: 25,
      cookTime: 15,
      servings: 3,
      difficulty: 'easy',
      status: 'approved',
      ingredients: [
        { name: 'Tôm sú', quantity: 300, unit: 'g' },
        { name: 'Thịt heo ba chỉ', quantity: 250, unit: 'g' },
        { name: 'Bánh tráng', quantity: 12, unit: 'lát' },
        { name: 'Bún tươi', quantity: 200, unit: 'g' },
        { name: 'Dưa leo', quantity: 1, unit: 'quả' },
        { name: 'Hành lá', quantity: 1, unit: 'bó' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Luộc chín tôm và thịt ba chỉ; bóc vỏ tôm chẻ đôi, thái lát mỏng thịt.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Làm ẩm bánh tráng, xếp rau sống, dưa leo, bún, thịt và tôm rồi cuộn chặt tay.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Salad ức gà áp chảo bơ',
      description:
        'Bữa ăn lành mạnh giàu đạm với ức gà mọng nước, quả bơ béo ngậy, cà chua bi và sốt chanh mật ong.',
      imageUrl: '/images/salad-ga.svg',
      category: catMap['mon-goi-salad'],
      author: admin._id,
      prepTime: 10,
      cookTime: 12,
      servings: 2,
      difficulty: 'easy',
      status: 'approved',
      ingredients: [
        { name: 'Ức gà', quantity: 300, unit: 'g' },
        { name: 'Quả bơ', quantity: 1, unit: 'quả' },
        { name: 'Cà chua', quantity: 2, unit: 'quả' },
        { name: 'Dưa leo', quantity: 1, unit: 'quả' },
        { name: 'Tỏi', quantity: 2, unit: 'tép' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Ướp ức gà với muối, tiêu, tỏi băm trong 10 phút rồi áp chảo mỗi mặt 5 phút.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 2,
          instruction: 'Cắt lát quả bơ, dưa leo, cà chua; bày lên đĩa cùng ức gà và rưới sốt chanh.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Chè bưởi nước cốt dừa',
      description:
        'Cùi bưởi giòn sần sật không hề đắng kết hợp đậu xanh bùi mềm và nước cốt dừa béo thơm.',
      imageUrl: '/images/che-buoi.svg',
      category: catMap['trang-mieng'],
      author: member1._id,
      prepTime: 40,
      cookTime: 35,
      servings: 4,
      difficulty: 'hard',
      status: 'approved',
      ingredients: [
        { name: 'Cùi bưởi tươi', quantity: 300, unit: 'g' },
        { name: 'Đậu xanh cà vỏ', quantity: 150, unit: 'g' },
        { name: 'Bột năng', quantity: 150, unit: 'g' },
        { name: 'Đường', quantity: 6, unit: 'thìa canh' },
        { name: 'Nước cốt dừa', quantity: 250, unit: 'ml' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Bóp muối cùi bưởi nhiều lần và xả sạch để hết hoàn toàn vị đắng, sau đó áo bột năng.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Luộc cùi bưởi đến khi nổi lên trong suốt rồi ngâm nước đá cho giòn.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 3,
          instruction: 'Nấu nước đường sánh nhẹ, thả đậu xanh hấp chín và cùi bưởi vào, chan nước cốt dừa khi ăn.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
    {
      title: 'Rau muống xào tỏi xanh giòn',
      description:
        'Món rau quốc dân đơn giản mà xanh mướt, giòn sần sật và thơm lừng mùi tỏi phi vàng.',
      imageUrl: '/images/rau-muong.svg',
      category: catMap['mon-xao-chien'],
      author: member2._id,
      prepTime: 10,
      cookTime: 7,
      servings: 3,
      difficulty: 'easy',
      status: 'pending',
      ingredients: [
        { name: 'Rau muống', quantity: 500, unit: 'g' },
        { name: 'Tỏi', quantity: 5, unit: 'tép' },
        { name: 'Nước mắm', quantity: 1, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Nhặt rau muống lấy đọt non, chần sơ qua nước sôi rồi vớt vào nước lạnh.',
          imageUrl: '/images/step-prep.svg',
        },
        {
          order: 2,
          instruction: 'Phi thơm tỏi đập dập, cho rau vào xào lửa lớn 2 phút, nêm nước mắm rồi tắt bếp.',
          imageUrl: '/images/step-cook.svg',
        },
      ],
    },
    {
      title: 'Bánh flan caramen mềm mịn',
      description:
        'Bánh flan béo thơm mùi trứng sữa, lớp caramen đắng nhẹ cân bằng, không bị rỗ khi hấp lửa nhỏ.',
      imageUrl: '/images/banh-flan.svg',
      category: catMap['trang-mieng'],
      author: member1._id,
      prepTime: 15,
      cookTime: 35,
      servings: 4,
      difficulty: 'medium',
      status: 'pending',
      ingredients: [
        { name: 'Trứng gà', quantity: 4, unit: 'quả' },
        { name: 'Sữa tươi không đường', quantity: 400, unit: 'ml' },
        { name: 'Đường', quantity: 5, unit: 'thìa canh' },
      ],
      steps: [
        {
          order: 1,
          instruction: 'Thắng đường thành caramen vàng nâu, tráng đều đáy khuôn bánh.',
          imageUrl: '/images/step-cook.svg',
        },
        {
          order: 2,
          instruction: 'Khuấy nhẹ trứng với sữa ấm rồi lọc qua rây cho mịn, đổ vào khuôn hấp 35 phút lửa nhỏ.',
          imageUrl: '/images/step-plate.svg',
        },
      ],
    },
  ];

  const createdRecipes = await Recipe.create(recipesData);
  const byTitle = createdRecipes.reduce((acc, r) => ({ ...acc, [r.title]: r }), {});

  console.log('Tạo đánh giá & bình luận mẫu...');
  const reviewsData = [
    { recipe: byTitle['Phở bò Hà Nội truyền thống']._id, user: member2._id, rating: 5, comment: 'Nước dùng trong và thơm mùi quế hồi rất chuẩn vị Hà Nội!' },
    { recipe: byTitle['Phở bò Hà Nội truyền thống']._id, user: admin._id, rating: 5, comment: 'Công thức chi tiết, dễ theo dõi từng bước.' },
    { recipe: byTitle['Bún chả Hà Nội than hoa']._id, user: member1._id, rating: 5, comment: 'Nướng bằng nồi chiên không dầu vẫn thơm ngon, cả nhà đều thích.' },
    { recipe: byTitle['Bún chả Hà Nội than hoa']._id, user: admin._id, rating: 4, comment: 'Nước chấm vừa miệng, nếu thêm đu đủ xanh sẽ tuyệt vời hơn.' },
    { recipe: byTitle['Cơm tấm sườn bì chả']._id, user: member2._id, rating: 5, comment: 'Sườn ướp mật ong mềm thấm vị, ăn rất đưa cơm.' },
    { recipe: byTitle['Canh chua cá lóc miền Tây']._id, user: member1._id, rating: 4, comment: 'Canh chua dịu, cá không bị tanh chút nào.' },
    { recipe: byTitle['Thịt kho trứng cút nước dừa']._id, user: member2._id, rating: 5, comment: 'Màu thịt lên cánh gián rất đẹp, trứng cút thấm vị.' },
    { recipe: byTitle['Thịt kho trứng cút nước dừa']._id, user: admin._id, rating: 5, comment: 'Món kho quốc dân, bảo quản tủ lạnh ăn 2 ngày càng ngon.' },
    { recipe: byTitle['Gà xào sả ớt cay thơm']._id, user: member1._id, rating: 4, comment: 'Cay nhẹ thơm lừng mùi sả, rất hợp ăn cơm nóng.' },
    { recipe: byTitle['Trứng chiên cà chua hành lá']._id, user: member2._id, rating: 5, comment: 'Siêu nhanh gọn cho sinh viên bận rộn!' },
    { recipe: byTitle['Trứng chiên cà chua hành lá']._id, user: admin._id, rating: 4, comment: 'Món đơn giản nhưng cân đối vị chua mặn rất ổn.' },
    { recipe: byTitle['Gỏi cuốn tôm thịt thanh mát']._id, user: member1._id, rating: 5, comment: 'Nhẹ bụng và tươi ngon, rất hợp cho buổi tối.' },
    { recipe: byTitle['Salad ức gà áp chảo bơ']._id, user: member2._id, rating: 5, comment: 'Ức gà không bị khô, sốt chanh ăn rất thanh.' },
    { recipe: byTitle['Chè bưởi nước cốt dừa']._id, user: member2._id, rating: 4, comment: 'Cùi bưởi giòn sần sật, hơi mất công sơ chế chút nhưng xứng đáng.' },
    {
      recipe: byTitle['Gà xào sả ớt cay thơm']._id,
      user: admin._id,
      rating: 1,
      comment: 'Bình luận mẫu bị gắn cờ vi phạm (spam quảng cáo ngoài).',
      isHidden: true,
      hiddenReason: 'Spam quảng cáo',
    },
  ];

  await Review.create(reviewsData);

  // Tính lại điểm trung bình & số lượt đánh giá bằng Aggregation
  for (const recipe of createdRecipes) {
    await Review.recalculateRecipeRating(recipe._id);
  }

  console.log('Tạo danh sách yêu thích mẫu...');
  await Favorite.create([
    { user: member1._id, recipe: byTitle['Bún chả Hà Nội than hoa']._id },
    { user: member1._id, recipe: byTitle['Salad ức gà áp chảo bơ']._id },
    { user: member1._id, recipe: byTitle['Canh chua cá lóc miền Tây']._id },
  ]);

  console.log('Tạo thực đơn tuần mẫu...');
  const currentWeek = getMondayISO();
  await MealPlan.create({
    user: member1._id,
    weekStart: currentWeek,
    slots: [
      { dayOfWeek: 0, mealType: 'breakfast', recipe: byTitle['Phở bò Hà Nội truyền thống']._id },
      { dayOfWeek: 0, mealType: 'lunch', recipe: byTitle['Cơm tấm sườn bì chả']._id },
      { dayOfWeek: 0, mealType: 'dinner', recipe: byTitle['Trứng chiên cà chua hành lá']._id },
      { dayOfWeek: 1, mealType: 'lunch', recipe: byTitle['Thịt kho trứng cút nước dừa']._id },
      { dayOfWeek: 1, mealType: 'dinner', recipe: byTitle['Canh chua cá lóc miền Tây']._id },
      { dayOfWeek: 2, mealType: 'lunch', recipe: byTitle['Gà xào sả ớt cay thơm']._id },
      { dayOfWeek: 2, mealType: 'dinner', recipe: byTitle['Gỏi cuốn tôm thịt thanh mát']._id },
    ],
  });

  console.log('Hoàn tất seed dữ liệu!');
  console.log('--- Tài khoản demo ---');
  console.log('Admin : admin@recipebook.vn  / Password@123');
  console.log('Member: member@recipebook.vn / Password@123');
  console.log('Member: linh@recipebook.vn   / Password@123');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Lỗi seed dữ liệu:', err);
  process.exit(1);
});
