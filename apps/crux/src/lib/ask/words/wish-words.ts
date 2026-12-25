import type { Wish } from "../about-me";

/** Something wanted in or near the home. Never what the person is, and never what a project has. */
export const WISH_WORDS: Record<"en" | "gu" | "hi", Record<Wish, string>> = {
  en: {
    vastu: "Wants a home that follows vastu", pooja_room: "Wants a pooja or prayer room", vegetarian_society: "Wants a vegetarian society", hospital_nearby: "Wants a hospital nearby", step_free: "Wants a lift or a ramp",
    temple: "Wants a temple nearby", derasar: "Wants a derasar nearby", mosque: "Wants a mosque nearby", church: "Wants a church nearby", gurdwara: "Wants a gurdwara nearby", other: "Wants a place of worship nearby",
  },
  gu: {
    vastu: "વાસ્તુ પ્રમાણેનું ઘર જોઈએ છે", pooja_room: "પૂજા કે પ્રાર્થના રૂમ જોઈએ છે", vegetarian_society: "શાકાહારી સોસાયટી જોઈએ છે", hospital_nearby: "નજીકમાં હોસ્પિટલ જોઈએ છે", step_free: "લિફ્ટ કે રૅમ્પ જોઈએ છે",
    temple: "નજીકમાં મંદિર જોઈએ છે", derasar: "નજીકમાં દેરાસર જોઈએ છે", mosque: "નજીકમાં મસ્જિદ જોઈએ છે", church: "નજીકમાં ચર્ચ જોઈએ છે", gurdwara: "નજીકમાં ગુરુદ્વારા જોઈએ છે", other: "નજીકમાં પ્રાર્થનાનું સ્થળ જોઈએ છે",
  },
  hi: {
    vastu: "वास्तु के अनुसार घर चाहिए", pooja_room: "पूजा या प्रार्थना का कमरा चाहिए", vegetarian_society: "शाकाहारी सोसायटी चाहिए", hospital_nearby: "पास में अस्पताल चाहिए", step_free: "लिफ़्ट या रैंप चाहिए",
    temple: "पास में मंदिर चाहिए", derasar: "पास में देरासर चाहिए", mosque: "पास में मस्जिद चाहिए", church: "पास में चर्च चाहिए", gurdwara: "पास में गुरुद्वारा चाहिए", other: "पास में प्रार्थना की जगह चाहिए",
  },
};
