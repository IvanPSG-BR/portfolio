export const DOMAINS = ["ivanpsg.me"];
export const LOGOTYPE = "IvanPSG";
export const FULL_NAME = "Ivan Pedro Sampaio Gonçalves";
export const REGION = "Salvador/BA";
export const CURRENT_COMPANY = "";

export interface Contacts {
    email: string,
    linkedin: string,
    whatsapp: number
}

export const CONTACTS: Contacts = {
    email: "ivanpedrosampaio@gmail.com",
    linkedin: "https://www.linkedin.com/in/ivanpsg-ti",
    whatsapp: 5571983937297
}

export interface Education {
    level: string,
    degree: string,
    academy: string,
    inProgress: boolean
}

export const EDUCATION: Education[] = [
    { 
        level: "Bacharelado",
        degree: "Sistemas de Informação",
        academy: "UNINASSAU",
        inProgress: true 
    },
    { 
        level: "Técnico",
        degree: "Informática",
        academy: "CEEP CPI Newton Sucupira",
        inProgress: false 
    }
]

