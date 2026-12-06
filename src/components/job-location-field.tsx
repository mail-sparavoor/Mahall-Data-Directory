"use client";

import { useState } from "react";
import {
  COUNTRIES,
  INDIA_STATES,
  INDIA_STATES_DISTRICTS,
  formatJobLocationValue,
  parseJobLocationValue,
} from "@/data/locations";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const fieldInputClass =
  "h-11 rounded-lg border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#064E3B] focus:ring-[#064E3B]/15";
const fieldLabelClass = "block text-sm font-medium text-slate-800 mb-1.5";

export function JobLocationField({
  value,
  onChange,
}: {
  value: string | null | undefined;
  onChange: (nextLocation: string) => void;
}) {
  const initial = parseJobLocationValue(value);
  const [country, setCountry] = useState(initial.country);
  const [stateName, setStateName] = useState(initial.state);
  const [district, setDistrict] = useState(initial.district);
  const [city, setCity] = useState(initial.city);

  const districts = stateName ? INDIA_STATES_DISTRICTS[stateName] ?? [] : [];

  function handleCountryChange(nextCountry: string) {
    setCountry(nextCountry);
    setStateName("");
    setDistrict("");
    setCity("");
    onChange(
      formatJobLocationValue({
        country: nextCountry,
        state: "",
        district: "",
        city: "",
      })
    );
  }

  function handleStateChange(nextState: string) {
    setStateName(nextState);
    setDistrict("");
    onChange(
      formatJobLocationValue({
        country: "India",
        state: nextState,
        district: "",
      })
    );
  }

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    onChange(
      formatJobLocationValue({
        country: "India",
        state: stateName,
        district: nextDistrict,
      })
    );
  }

  function handleCityChange(nextCity: string) {
    setCity(nextCity);
    onChange(
      formatJobLocationValue({
        country,
        city: nextCity,
      })
    );
  }

  return (
    <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div>
        <label className={fieldLabelClass}>Job Country</label>
        <Select
          className={fieldInputClass}
          value={country}
          onChange={(e) => handleCountryChange(e.target.value)}
        >
          <option value="">Select country</option>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      {country === "India" && (
        <>
          <div>
            <label className={fieldLabelClass}>State</label>
            <Select
              className={fieldInputClass}
              value={stateName}
              onChange={(e) => handleStateChange(e.target.value)}
            >
              <option value="">Select state</option>
              {INDIA_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className={fieldLabelClass}>District</label>
            <Select
              className={fieldInputClass}
              value={district}
              onChange={(e) => handleDistrictChange(e.target.value)}
              disabled={!stateName}
            >
              <option value="">
                {stateName ? "Select district" : "Select state first"}
              </option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>
        </>
      )}

      {country && country !== "India" && (
        <div className="sm:col-span-2">
          <label className={fieldLabelClass}>Location / City</label>
          <Input
            className={fieldInputClass}
            placeholder={`Enter city or location in ${country}`}
            value={city}
            onChange={(e) => handleCityChange(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
