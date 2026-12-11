export const GROCERIES = [
{category:'Vegetables',name:'Potato'},{category:'Vegetables',name:'Onion'},{category:'Vegetables',name:'Tomato'},{category:'Vegetables',name:'Cabbage'},{category:'Staples',name:'Rice'},{category:'Staples',name:'Wheat flour (Atta)'},{category:'Dairy & protein',name:'Paneer'},{category:'Vegetables',name:'Spinach'},{category:'Staples',name:'Poha'},{category:'Pulses & legumes',name:'Toor dal'},{category:'Pulses & legumes',name:'Moong dal'},{category:'Pulses & legumes',name:'Masoor dal'},{category:'Pulses & legumes',name:'Chana dal'},{category:'Pulses & legumes',name:'Kala chana'},{category:'Pulses & legumes',name:'Kabuli chana'},{category:'Pulses & legumes',name:'Haricot beans'},{category:'Pulses & legumes',name:'Groundnuts'},{category:'Dairy & protein',name:'Eggs'},{category:'Staples',name:'Dosa batter'},{category:'Vegetables',name:'Cauliflower'},{category:'Vegetables',name:'Capsicum'},{category:'Vegetables',name:'Bottle gourd (Lauki)'},{category:'Vegetables',name:'Ridge gourd (Turai)'},{category:'Vegetables',name:'Carrot'},{category:'Vegetables',name:'Ladyfinger (Bhindi)'},{category:'Vegetables',name:'Brinjal – Large'},{category:'Vegetables',name:'Brinjal – Small'},{category:'Vegetables',name:'Bharta brinjal'},{category:'Vegetables',name:'French beans'},{category:'Vegetables',name:'Green peas'},{category:'Vegetables',name:'Broad beans (Papdi)'},{category:'Vegetables',name:'Cluster beans (Gawar)'},{category:'Vegetables',name:'Fenugreek leaves (Methi)'},{category:'Vegetables',name:'Dill leaves (Shepu)'},{category:'Vegetables',name:'Amaranth leaves'},{category:'Vegetables',name:'Broccoli'},{category:'Vegetables',name:'Ginger'},{category:'Vegetables',name:'Coriander leaves'},{category:'Vegetables',name:'Garlic'},{category:'Vegetables',name:'Green chilli'},{category:'Vegetables',name:'Lemon'},{category:'Staples',name:'Noodles'},{category:'Staples',name:'Bread'},{category:'Staples',name:'Suji / Rawa'},{category:'Staples',name:'Besan'},{category:'Staples',name:'Pasta'},{category:'Staples',name:'Vermicelli (Seviyan)'},{category:'Pulses & legumes',name:'Urad dal'},{category:'Pulses & legumes',name:'Mixed sprouts'},{category:'Pulses & legumes',name:'Whole masoor'},{category:'Pulses & legumes',name:'Panchmel mix dal'},{category:'Pulses & legumes',name:'Whole green moong'},{category:'Pulses & legumes',name:'Rajma'},{category:'Pulses & legumes',name:'Lobia (Black-eyed peas)'},{category:'Dairy & protein',name:'Soya chunks'},{category:'Staples',name:'Sugar'},{category:'Pulses & legumes',name:'Moth beans (Matki)'},{category:'Pulses & legumes',name:'White peas'},{category:'Pulses & legumes',name:'Chana – whole brown'},{category:'Dairy & protein',name:'Cheese'},{category:'Dairy & protein',name:'Cream'},{category:'Staples',name:'Sabudana'},{category:'Dairy & protein',name:'Butter'},{category:'Dairy & protein',name:'Curd (plain yogurt)'}
];
const rows = [
['Breakfast','Poha|Kanda Poha|Batata Poha|Vegetable Poha|Upma|Vegetable Upma|Rava Upma|Vermicelli Upma|Dosa|Masala Dosa|Onion Dosa|Uttapam|Onion Uttapam|Vegetable Uttapam|Besan Chilla|Moong Dal Chilla|Suji Chilla|Aloo Paratha|Gobi Paratha|Methi Paratha|Methi Thepla|Sabudana Khichdi|Vegetable Sandwich|Aloo Sandwich|Egg Omelette'],
['Lunch – Vegetable dishes','Aloo Gobi|Aloo Matar|Aloo Capsicum|Aloo Methi|Aloo Palak|Aloo Beans|Bhindi Masala|Cabbage Potato Sabzi|Gawar Aloo|Lauki Chana Dal (dry-style)|Turai Masala|Baingan Bharta|Baingan Masala|Bharwa Baingan|Methi Malai Matar|Palak Paneer|Spinach Aloo|Dill Leaves Sabzi|Amaranth Leaves Sabzi|Mixed Vegetable Sabzi'],
['Lunch – Paneer and protein','Paneer Bhurji|Kadai Paneer|Paneer Masala|Paneer Matar|Palak Paneer|Paneer Methi|Soya Aloo|Mixed Sprouts Sabzi|Matki Usal|Moong Usal|Kala Chana Sukha|Chana Masala|Chole|Rajma Masala|Lobia Masala|White Peas Masala|Haricot Beans Masala|Dry Kala Chana Masala|Matki Masala|Green Moong Masala'],
['Lunch – Rice dishes',''],
['Dinner – Vegetable dishes','Aloo Rassa|Aloo Matar Rassa|Aloo Baingan|Aloo Palak|Aloo Gobi|Baingan Bharta|Baingan Masala|Bharwa Baingan|Lauki Sabzi|Lauki Chana Dal|Turai Sabzi|Gobi Masala|Gobi Matar|Bhindi Masala|Bhindi Fry|Cabbage Masala|Cabbage Peas|Mixed Vegetable Curry|Vegetable Korma|Capsicum Masala'],
['Dinner – Dal and pulses','Dal Fry|Dal Palak|Toor Dal|Moong Dal|Masoor Dal|Chana Dal|Mixed Dal|Dal Makhani|Kala Chana Curry|Matki Usal|Moong Usal|Sprouts Curry|Rajma Masala|Chole|Lobia Curry|White Peas Curry|Haricot Beans Curry|Soya Chunk Curry'],
['Dinner – Paneer and special dishes','Paneer Bhurji|Paneer Butter Masala|Paneer Masala|Kadai Paneer|Paneer Matar|Palak Paneer|Paneer Capsicum|Paneer Tikka Masala|Soya Chunk Masala|Soya Keema|Egg Curry|Egg Bhurji|Egg Masala'],
['Dinner – Rice and special dinners','Dal Chawal + Potato Wedges|Vegetable Pulao|Peas Pulao|Jeera Rice|Masala Rice|Tomato Rice|Masala Khichdi|Vegetable Fried Rice']
];
// Mark dishes whose usual preparation is too liquid for a lunch tiffin.
 // Dry-style preparations (such as the explicitly listed Lauki Chana Dal) stay eligible.
const WATERY_DISHES = new Set([
  'Aloo Rassa',
  'Aloo Matar Rassa',
  'Dal Fry',
  'Dal Palak',
  'Toor Dal',
  'Moong Dal',
  'Masoor Dal',
  'Chana Dal',
  'Mixed Dal',
  'Dal Makhani',
  'Lauki Chana Dal',
  'Dal Chawal + Potato Wedges'
]);

export const DISHES = rows.flatMap(([category, names]) => names ? names.split('|').filter(Boolean).map(name => ({
  category,
  name,
  egg:/^Egg /.test(name),
  watery:WATERY_DISHES.has(name)
})) : []);
