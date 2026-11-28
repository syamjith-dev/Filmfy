import mongoose, { Document, Model, Schema } from "mongoose";

export interface IWatchlist extends Document {
  userId: mongoose.Types.ObjectId;
  movieId: number;
  title?: string;
  poster?: string;
  backdrop?: string;
  vote_average?: number;
  original_language?: string;
  overview?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const watchlistSchema = new Schema<IWatchlist>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    movieId: {
      type: Number,
      required: true,
    },
    title: String,
    poster: String,
    backdrop: String,
    vote_average: Number,
    original_language: String,
    overview: String,
  },
  { timestamps: true }
);

// Preserve existing MongoDB collection name "watchlists" (model name "watchlist")
const Watchlist: Model<IWatchlist> =
  mongoose.models.watchlist ||
  mongoose.model<IWatchlist>("watchlist", watchlistSchema);

export default Watchlist;
