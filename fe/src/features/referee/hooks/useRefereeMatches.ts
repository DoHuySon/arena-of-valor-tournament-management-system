import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { getMyMatches, RefereeMatch } from "../../../api/refereeAPI";

export const useRefereeMatches = () => {
  const [matches, setMatches] = useState<RefereeMatch[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const data = await getMyMatches();
      setMatches(data);
    } catch (error) {
      console.error("Failed to load matches:", error);
      toast.error("Không thể tải danh sách trận đấu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  return {
    matches,
    loading,
    loadMatches,
  };
};
