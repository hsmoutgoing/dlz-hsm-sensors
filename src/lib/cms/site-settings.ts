import { z } from "zod";

const text = z.string().trim().min(1).max(180);
const phone = z.string().trim().regex(/^\+?[0-9 ()-]{6,32}$/).refine(value => value.replace(/\D/g, "").length >= 6);
export const contactSchema = z.object({
  legalName: text, legalNameZh: text,
  primaryName: text, primaryNameZh: text, primaryPhone: phone,
  secondaryName: text, secondaryNameZh: text, secondaryPhone: phone,
  email: z.string().trim().email().max(160),
  addressEn: text, addressZh: text, hoursEn: text, hoursZh: text,
});

export type ContactSettings = z.infer<typeof contactSchema>;

export const defaultContact: ContactSettings = {
  legalName: "HSM Sensor Technology (Xiamen) Co., Ltd.",
  legalNameZh: "海思迈（厦门）传感技术有限公司",
  primaryName: "Manager Wang", primaryNameZh: "王经理", primaryPhone: "+86 183 5022 6317",
  secondaryName: "Manager Wu", secondaryNameZh: "吴经理", secondaryPhone: "+86 136 5500 0701",
  email: "157583564@qq.com",
  addressEn: "No. 582 Hengtian Road, Jimei District, Xiamen, Fujian 361000, China",
  addressZh: "福建省厦门市集美区珩田路582号",
  hoursEn: "Mon–Fri, 08:30–18:00 (GMT+8)",
  hoursZh: "周一至周五 08:30–18:00（北京时间）",
};

export const contactLabels: Record<keyof ContactSettings, string> = {
  legalName: "公司名称（英文）", legalNameZh: "公司名称（中文）",
  primaryName: "第一联系人（英文）", primaryNameZh: "第一联系人（中文）", primaryPhone: "第一联系电话",
  secondaryName: "第二联系人（英文）", secondaryNameZh: "第二联系人（中文）", secondaryPhone: "第二联系电话",
  email: "联系邮箱", addressEn: "地址（英文）", addressZh: "地址（中文）",
  hoursEn: "工作时间（英文）", hoursZh: "工作时间（中文）",
};

export function brandLabel(name: string) {
  return ["HSM Sensor", "海思迈传感"].includes(name.trim()) ? "HSM Sensors" : name;
}

export function normalizeContact(contact: ContactSettings): ContactSettings {
  return {
    ...contact,
    addressEn: /\b586\s+Hengtian Road\b/i.test(contact.addressEn) ? defaultContact.addressEn : contact.addressEn,
    addressZh: contact.addressZh.includes('珩田路586') ? defaultContact.addressZh : contact.addressZh,
  };
}

export function phoneHref(number: string) {
  return "tel:" + number.replace(/[^+0-9]/g, "");
}
