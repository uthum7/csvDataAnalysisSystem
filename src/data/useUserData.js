import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'feedbackData';

export function useUserData() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setData(JSON.parse(stored));
      } catch (error) {
        console.error("Failed to parse localStorage data:", error);
        setData([]);
      }
    }
  }, []);

  const addData = useCallback((newEntry) => {
    const updated = [...data, newEntry];
    setData(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, [data]);

  const clearData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setData([]);
  }, []);

  const loadData = useCallback((newData) => {
    if (Array.isArray(newData)) {
      setData(newData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    } else {
      console.error("loadData expects an array of objects.");
    }
  }, []);

  return { data, addData, clearData, loadData };
}