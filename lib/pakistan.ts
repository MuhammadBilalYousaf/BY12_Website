export const PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad", "Azad Kashmir", "Gilgit-Baltistan"]

const BY_PROVINCE: Record<string, string[]> = {
  Punjab: ["Lahore", "Faisalabad", "Rawalpindi", "Multan", "Gujranwala", "Sialkot", "Bahawalpur", "Sargodha", "Sheikhupura", "Jhang", "Gujrat", "Kasur", "Rahim Yar Khan", "Sahiwal", "Okara", "Wah Cantt", "Dera Ghazi Khan", "Chiniot", "Jhelum", "Attock", "Chakwal", "Mianwali", "Khanewal", "Hafizabad", "Muridke", "Toba Tek Singh", "Vehari", "Burewala", "Pakpattan", "Narowal", "Mandi Bahauddin", "Layyah", "Muzaffargarh", "Lodhran", "Bhakkar", "Khushab", "Nankana Sahib", "Taxila", "Murree"],
  Sindh: ["Karachi", "Hyderabad", "Sukkur", "Larkana", "Nawabshah", "Mirpur Khas", "Jacobabad", "Shikarpur", "Khairpur", "Dadu", "Thatta", "Badin", "Ghotki", "Kotri"],
  "Khyber Pakhtunkhwa": ["Peshawar", "Mardan", "Abbottabad", "Mingora", "Swat", "Kohat", "Nowshera", "Dera Ismail Khan", "Mansehra", "Swabi", "Charsadda", "Haripur", "Bannu", "Chitral", "Timergara"],
  Balochistan: ["Quetta", "Gwadar", "Turbat", "Khuzdar", "Hub", "Chaman", "Sibi", "Zhob", "Loralai"],
  Islamabad: ["Islamabad"],
  "Azad Kashmir": ["Muzaffarabad", "Mirpur", "Kotli", "Rawalakot", "Bhimber", "Bagh"],
  "Gilgit-Baltistan": ["Gilgit", "Skardu", "Hunza", "Chilas"],
}

export const CITY_LIST = Object.values(BY_PROVINCE).flat().sort()
export const provinceOf = (city: string) => Object.entries(BY_PROVINCE).find(([, list]) => list.some(c => c.toLowerCase() === city.trim().toLowerCase()))?.[0] || ""
