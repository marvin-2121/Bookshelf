interface StarRatingProps {
  rating: number; // 1–10
  size?: "sm" | "md" | "lg";
  showNumber?: boolean;
}

export default function StarRating({
  rating,
  size = "md",
  showNumber = true,
}: StarRatingProps) {
  const starValue = rating / 2; // map 1-10 to 0.5-5
  const fullStars = Math.floor(starValue);
  const hasHalf = starValue - fullStars >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

  const sizeMap = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  const starSize = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  return (
    <div className={`flex items-center gap-1 ${sizeMap[size]}`}>
      <div className={`flex ${starSize[size]}`}>
        {Array.from({ length: fullStars }).map((_, i) => (
          <span key={`full-${i}`} className="text-yellow-400">
            ★
          </span>
        ))}
        {hasHalf && <span className="text-yellow-400 opacity-60">★</span>}
        {Array.from({ length: emptyStars }).map((_, i) => (
          <span key={`empty-${i}`} className="text-white/20">
            ★
          </span>
        ))}
      </div>
      {showNumber && (
        <span className="text-white/60 font-medium">{rating}/10</span>
      )}
    </div>
  );
}
