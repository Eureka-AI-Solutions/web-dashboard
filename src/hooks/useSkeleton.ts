const useSkeleton = (isLoading: boolean, count: number = 5) => {
  if (!isLoading) return null;
  return Array.from({ length: count }, (_, i) => i);
};

export default useSkeleton;
