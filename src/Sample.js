/**
 * Menu Site: made-up sample content for the Google Sheet. Nothing here is a real business.
 */

var SAMPLE_INFO = [
  ['Field', 'Value'],
  ['Name', 'Driftwood Café (sample)'],
  ['Tagline', 'Coffee, chowder and pie by the bay'],
  ['Phone', '(707) 555-0142'],
  ['Address', '123 Example St, Arcata, CA 95521'],
  ['Map link', ''],
  ['Order link', ''],
  ['Instagram', ''],
  ['Facebook', ''],
  ['Type', 'CafeOrCoffeeShop'],
  ['Cuisine', 'American, coffee'],
];

var SAMPLE_MENU = [
  ['Section', 'Item', 'Description', 'Price', 'Tags', 'Available'],
  ['Coffee', 'Drip coffee', 'Locally roasted, free refills', '3.25', 'vegan', 'yes'],
  ['Coffee', 'Latte', 'Double shot, any milk', '5.75', '', 'yes'],
  ['Coffee', 'Oat milk mocha', 'House chocolate', '6.50', 'vegan', 'yes'],
  ['Breakfast', 'Breakfast burrito', 'Eggs, potatoes, cheddar, salsa verde', '11.50', '', 'yes'],
  ['Breakfast', 'Avocado toast', 'Sourdough, chili flakes, lemon', '10.50', 'vegetarian', 'yes'],
  ['Lunch', 'Clam chowder bowl', 'With sourdough', '12.95', '', 'yes'],
  ['Lunch', 'Turkey pesto sandwich', 'Provolone, greens, focaccia', '13.50', '', 'yes'],
  ['Lunch', 'Soup of the day', 'Ask us', 'Market price', '', 'yes'],
  ['Sweets', 'Blackberry pie', 'By the slice, while it lasts', '5.95', 'vegetarian', 'no'],
];

var SAMPLE_HOURS = [
  ['Day', 'Opens', 'Closes'],
  ['Monday', 'Closed', ''],
  ['Tuesday', '7 am', '3 pm'],
  ['Wednesday', '7 am', '3 pm'],
  ['Thursday', '7 am', '3 pm'],
  ['Friday', '7 am', '3 pm'],
  ['Friday', '5 pm', '9 pm'],
  ['Saturday', '8 am', '9 pm'],
  ['Sunday', '8 am', '2 pm'],
];

var SAMPLE_SPECIAL = [
  ['Date', 'Opens', 'Closes', 'Note'],
  ['2026-12-24', '7 am', '12 pm', 'Christmas Eve: closing early'],
  ['2026-12-25', 'Closed', '', 'Merry Christmas!'],
  ['2027-01-01', 'Closed', '', 'Happy New Year'],
];

if (typeof module !== 'undefined') {
  module.exports = { SAMPLE_INFO: SAMPLE_INFO, SAMPLE_MENU: SAMPLE_MENU, SAMPLE_HOURS: SAMPLE_HOURS, SAMPLE_SPECIAL: SAMPLE_SPECIAL };
}
