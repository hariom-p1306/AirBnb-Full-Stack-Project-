
const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");

const listingSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    image: {
      url: {
        type: String,
        default: "",
      },

      filename: {
        type: String,
        default: "",
      },

      attribution: {
        author: {
          type: String,
          default: "",
        },

        license: {
          type: String,
          default: "",
        },

        licenseUrl: {
          type: String,
          default: "",
        },

        sourceUrl: {
          type: String,
          default: "",
        },
      },
    },

    price: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    location: {
      type: String,
      required: true,
      trim: true,
    },

    country: {
      type: String,
      required: true,
      trim: true,
    },

    // Normalized fields for optimized search
    titleSearch: {
      type: String,
      default: "",
    },

    locationSearch: {
      type: String,
      default: "",
    },

    countrySearch: {
      type: String,
      default: "",
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Trending",
        "Rooms",
        "Iconic Cities",
        "Mountain",
        "Amazing Pools",
        "Camping",
        "Farms",
        "Boats",
      ],
    },

    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reviews: [
      {
        type: Schema.Types.ObjectId,
        ref: "Review",
      },
    ],
  },
  { timestamps: true }
);

// Maintain normalized search fields before saving
listingSchema.pre("save", function (next) {
  this.titleSearch = this.title.trim().toLowerCase();
  this.locationSearch = this.location.trim().toLowerCase();
  this.countrySearch = this.country.trim().toLowerCase();

  next();
});

// Delete associated reviews when a listing is deleted
listingSchema.post("findOneAndDelete", async (listing) => {
  if (listing) {
    await Review.deleteMany({ _id: { $in: listing.reviews } });
  }
});

const Listing = mongoose.model("Listing", listingSchema);

module.exports = Listing;
