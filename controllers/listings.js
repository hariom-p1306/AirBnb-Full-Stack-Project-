
const Listing = require("../models/listing");
const Booking = require("../models/booking");

// ================= INDEX / LISTINGS =================

module.exports.index = async (req, res) => {
  try {
    const {
      category,
      q,
      minPrice,
      maxPrice,
      sort,
      page = 1
    } = req.query;

    // PAGINATION
    const limit = 20;

    const requestedPage = Math.max(
      1,
      parseInt(page, 10) || 1
    );

    // FILTER
    const filter = {};

    // CATEGORY FILTER
    if (category && category !== "All") {
      filter.category = category;
    }

    // SEARCH FILTER

    if (typeof q === "string" && q.trim() !== "") {
      const searchText = q.trim().toLowerCase();

      // Escape special regex characters
      const escapedSearchText = searchText.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(`^${escapedSearchText}`);

      filter.$or = [
        { titleSearch: searchRegex },
        { locationSearch: searchRegex },
        { countrySearch: searchRegex },
      ];
    }

    // PRICE FILTER
    const min = Number(minPrice);
    const max = Number(maxPrice);

    if (
      minPrice !== undefined &&
      minPrice !== "" &&
      Number.isFinite(min) &&
      min >= 0
    ) {
      filter.price = {
        ...filter.price,
        $gte: min
      };
    }

    if (
      maxPrice !== undefined &&
      maxPrice !== "" &&
      Number.isFinite(max) &&
      max >= 0
    ) {
      filter.price = {
        ...filter.price,
        $lte: max
      };
    }

    // SORTING
    let sortOption;

    if (sort === "price_asc") {
      sortOption = { price: 1, _id: 1 };
    } else if (sort === "price_desc") {
      sortOption = { price: -1, _id: 1 };
    } else {
      sortOption = { createdAt: -1, _id: -1 };
    }

    // COUNT TOTAL LISTINGS
    const totalListings = await Listing.countDocuments(filter);

    const totalPages = Math.ceil(totalListings / limit);

    // VALIDATE CURRENT PAGE
    const currentPage = totalPages > 0
      ? Math.min(requestedPage, totalPages)
      : 1;

    // FETCH PAGINATED LISTINGS
    const allListings = await Listing.find(filter)
      .populate("reviews")
      .sort(sortOption)
      .skip((currentPage - 1) * limit)
      .limit(limit);

    // CALCULATE AVERAGE RATING
    allListings.forEach((listing) => {
      if (listing.reviews && listing.reviews.length > 0) {
        const totalRating = listing.reviews.reduce(
          (sum, review) => sum + (Number(review.rating) || 0),
          0
        );

        listing.avgRating = (
          totalRating / listing.reviews.length
        ).toFixed(1);
      } else {
        listing.avgRating = "New";
      }
    });

    // RENDER LISTINGS PAGE
    res.render("listings/index", {
      allListings,
      category,
      q,
      minPrice,
      maxPrice,
      sort,
      currentPage,
      totalPages,
      totalListings
    });

  } catch (err) {
    console.error("Listings index error:", err);

    req.flash("error", "Unable to load listings. Please try again.");

    res.redirect("/");
  }
};


// ================= NEW LISTING FORM =================

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs");
};


// ================= SHOW LISTING =================

module.exports.showListing = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id)
    .populate({
      path: "reviews",
      populate: {
        path: "author"
      }
    })
    .populate("owner");

  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }

  // FIND USERS WITH COMPLETED PAID BOOKINGS
  const paidBookings = await Booking.find({
    listing: id,
    paymentStatus: "paid"
  }).select("guest");

  const verifiedGuests = paidBookings.map((booking) =>
    booking.guest.toString()
  );

  // FIND UNAVAILABLE BOOKING DATES
  const unavailableBookings = await Booking.find({
    listing: id,
    status: "accepted",
    paymentStatus: "paid"
  }).select("checkIn checkOut");

  res.render("listings/show.ejs", {
    listing,
    verifiedGuests,
    unavailableBookings
  });
};


// ================= CREATE LISTING =================

module.exports.createListing = async (req, res, next) => {
  try {
    const newListing = new Listing(req.body.listing);

    newListing.owner = req.user._id;

    if (req.file) {
      newListing.image = {
        url: req.file.path,
        filename: req.file.filename
      };
    }

    await newListing.save();

    req.flash("success", "New Listing Created!");

    res.redirect("/listings");

  } catch (err) {
    next(err);
  }
};


// ================= HOST MY LISTINGS =================

module.exports.myListings = async (req, res) => {
  const listings = await Listing.find({
    owner: req.user._id
  })
    .populate("reviews")
    .sort({ createdAt: -1 });

  listings.forEach((listing) => {
    if (listing.reviews && listing.reviews.length > 0) {
      const totalRating = listing.reviews.reduce(
        (sum, review) => sum + (Number(review.rating) || 0),
        0
      );

      listing.avgRating = (
        totalRating / listing.reviews.length
      ).toFixed(1);
    } else {
      listing.avgRating = "New";
    }
  });

  res.render("listings/myListings", { listings });
};


// ================= EDIT LISTING FORM =================

module.exports.renderEditForm = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }

  let originalImageUrl = listing.image.url;

  originalImageUrl = originalImageUrl.replace(
    "/upload",
    "/upload/w_250,h_250"
  );

  res.render("listings/edit", {
    listing,
    originalImageUrl
  });
};


// ================= UPDATE LISTING =================

module.exports.updateListing = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }

  listing.set(req.body.listing);

  if (req.file) {
    listing.image = {
      url: req.file.path,
      filename: req.file.filename
    };
  }

  await listing.save();

  req.flash("success", "Listing Updated!");

  res.redirect(`/listings/${id}`);
};


// ============== DELETE LISTING =================

module.exports.destroyListing = async (req, res) => {
  const { id } = req.params;

  // DELETE RELATED BOOKINGS
  await Booking.deleteMany({
    listing: id
  });

  // DELETE LISTING
  await Listing.findByIdAndDelete(id);

  req.flash("success", "Listing deleted successfully!");

  res.redirect("/listings");
};
