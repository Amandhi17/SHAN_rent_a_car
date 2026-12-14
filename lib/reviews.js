// Google reviews shown on the home page. Copied from the public Google Maps listing of
// Shan Rent A Car (no Google API key needed), word for word. Update the rating, count and reviews here
// when new reviews come in.
export const GOOGLE_PLACE_ID = 'ChIJb8UOvjo64zoR1FpgFEjv4-I';

export const googleReviews = {
  rating: 4.9,
  count: 100,
  writeUrl: `https://search.google.com/local/writereview?placeid=${GOOGLE_PLACE_ID}`,
  allUrl: `https://search.google.com/local/reviews?placeid=${GOOGLE_PLACE_ID}`,
  reviews: [
    {
      name: 'Poornima Wijebandara',
      meta: 'Local Guide · 54 reviews',
      date: 'Dec 2026',
      stars: 5,
      photo: 'https://lh3.googleusercontent.com/a/ACg8ocK-Mh9BkmZKrZWCxSbCiJerYkysgE_myTvV_kqgLfHigxQRCfLT=w96-h96-p-rp-mo-ba12-br100',
      text: "I've been renting cars from Shan since 2019. He gives a great service and I highly recommend this place. The vehicles are in good condition and nothing was there for me to worry about.",
    },
    {
      name: 'Fathima Azha',
      meta: '',
      date: 'Nov 2026',
      stars: 5,
      photo: 'https://lh3.googleusercontent.com/a/ACg8ocJkjzRLH0zvW3ly-b4XQFz4wUZi83MP07Yg3VM0CoAJ0TOXTQ=w96-h96-p-rp-mo-br100',
      text: 'I recently rented a car from Shan Rent a Car in kurunagala, and I am extremely happy with their service. From the start to the finish, the entire process was seamless and professional.\nThe car provided to me was in impeccable condition—exceptionally clean, well-maintained, and drove smoothly. It made my trip completely hassle-free. The customer service was equally impressive',
    },
    {
      name: 'chef manee',
      meta: '',
      date: 'Oct 2026',
      stars: 5,
      photo: 'https://lh3.googleusercontent.com/a/ACg8ocIP2L4qgZPMJE54YgVN1oK8XJcS1h695zoDwYYm9VRT64xTig=w96-h96-p-rp-mo-br100',
      text: 'Shan Rent a car is absolutely perfect..!!!\nSo flexible, Great service and value for money..!\nAlso, Trustworthy. The Drivers are very clean and professional..!! Shan always follow up on the vehicle status till rerun it.\nRecommend for everyone who come to Sri Lanka for a Vacation.!!!!',
    },
    {
      name: 'Ruwan Premathilaka',
      meta: '',
      date: 'Sep 2026',
      stars: 5,
      photo: 'https://lh3.googleusercontent.com/a-/ALV-UjXgu4jpQuQGESHUTuCpALPNeD67cBS0zcq-f_nL1qBEu0R1P3Y=w96-h96-p-rp-mo-br100',
      text: 'Had a really good experience with Shan Rent A Car. I rented a Wagon R, and the car was clean, comfortable, in good condition and very reasonable prices. The service was friendly and hassle-free, with a very helpful team and a friendly.\n\nHighly recommended! ⭐⭐⭐⭐⭐\nWishing Shan Rent A Car and the entire team continued success and all the very best for the future.  🎉🚗💐🤲✨💯\n\nThank you Shan Rent A Car, for your excellent service',
    },
    {
      name: 'Anushka Wijesinghe',
      meta: '',
      date: 'Mar 2026',
      stars: 5,
      photo: 'https://lh3.googleusercontent.com/a-/ALV-UjWp41cmEgPvSY9mgU7jd-TEBvzXZqlER3ThZugxyt2GAGkxcMY=w96-h96-p-rp-mo-br100',
      text: 'I rented a mini van for one month from Shan Rent A Car. The vehicle was clean and well maintained.\n\nMore importantly, it was a pleasure doing business with Shan. He is very friendly and trustworthy.\n\nThe process was very quick and smooth, with no unnecessary documentation or huge cash deposits like you often find with other rental companies.\n\nAlthough I currently reside in Kurunegala and my permanent address is in Colombo, he was flexible enough to lend the vehicle without any hesitation.\n\nDefinitely recommended. Great service. Thank you!',
    },
  ],
};
