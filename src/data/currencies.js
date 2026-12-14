// code|name|symbol|country (ISO2)|region|units per 1 USD (indicative snapshot, refresh or edit in-app)
const RAW = `USD|US Dollar|$|US|Americas|1
CAD|Canadian Dollar|C$|CA|Americas|1.40
MXN|Mexican Peso|MX$|MX|Americas|18.4
BRL|Brazilian Real|R$|BR|Americas|5.4
ARS|Argentine Peso|AR$|AR|Americas|1450
CLP|Chilean Peso|CL$|CL|Americas|950
COP|Colombian Peso|CO$|CO|Americas|3900
PEN|Peruvian Sol|S/|PE|Americas|3.4
UYU|Uruguayan Peso|$U|UY|Americas|40
PYG|Paraguayan Guarani|₲|PY|Americas|7100
BOB|Bolivian Boliviano|Bs|BO|Americas|6.91
VES|Venezuelan Bolivar|Bs.S|VE|Americas|230
GTQ|Guatemalan Quetzal|Q|GT|Americas|7.65
HNL|Honduran Lempira|L|HN|Americas|26.3
NIO|Nicaraguan Cordoba|C$|NI|Americas|36.8
CRC|Costa Rican Colon|₡|CR|Americas|500
PAB|Panamanian Balboa|B/.|PA|Americas|1
DOP|Dominican Peso|RD$|DO|Americas|63
CUP|Cuban Peso|₱|CU|Americas|24
JMD|Jamaican Dollar|J$|JM|Americas|160
TTD|Trinidad and Tobago Dollar|TT$|TT|Americas|6.8
BBD|Barbadian Dollar|Bds$|BB|Americas|2
BSD|Bahamian Dollar|B$|BS|Americas|1
BZD|Belize Dollar|BZ$|BZ|Americas|2
HTG|Haitian Gourde|G|HT|Americas|131
XCD|East Caribbean Dollar|EC$|AG|Americas|2.7
AWG|Aruban Florin|ƒ|AW|Americas|1.79
XCG|Caribbean Guilder|ƒ|CW|Americas|1.79
KYD|Cayman Islands Dollar|CI$|KY|Americas|0.83
BMD|Bermudian Dollar|BD$|BM|Americas|1
GYD|Guyanese Dollar|G$|GY|Americas|209
SRD|Surinamese Dollar|Sr$|SR|Americas|38
FKP|Falkland Islands Pound|£|FK|Americas|0.75
EUR|Euro|€|EU|Europe|0.86
GBP|British Pound|£|GB|Europe|0.75
CHF|Swiss Franc|CHF|CH|Europe|0.80
SEK|Swedish Krona|kr|SE|Europe|9.4
NOK|Norwegian Krone|kr|NO|Europe|10.0
DKK|Danish Krone|kr|DK|Europe|6.42
ISK|Icelandic Krona|kr|IS|Europe|125
PLN|Polish Zloty|zł|PL|Europe|3.65
CZK|Czech Koruna|Kč|CZ|Europe|21
HUF|Hungarian Forint|Ft|HU|Europe|335
RON|Romanian Leu|lei|RO|Europe|4.38
RSD|Serbian Dinar|din|RS|Europe|101
UAH|Ukrainian Hryvnia|₴|UA|Europe|41.5
RUB|Russian Ruble|₽|RU|Europe|80
BYN|Belarusian Ruble|Br|BY|Europe|3.0
MDL|Moldovan Leu|L|MD|Europe|17
ALL|Albanian Lek|L|AL|Europe|83
MKD|Macedonian Denar|den|MK|Europe|53
BAM|Bosnia-Herzegovina Convertible Mark|KM|BA|Europe|1.68
GEL|Georgian Lari|₾|GE|Europe|2.72
AMD|Armenian Dram|֏|AM|Europe|382
AZN|Azerbaijani Manat|₼|AZ|Europe|1.70
TRY|Turkish Lira|₺|TR|Europe|42
GIP|Gibraltar Pound|£|GI|Europe|0.75
AED|UAE Dirham|AED|AE|Middle East|3.673
SAR|Saudi Riyal|SR|SA|Middle East|3.75
QAR|Qatari Riyal|QR|QA|Middle East|3.64
KWD|Kuwaiti Dinar|KD|KW|Middle East|0.307
BHD|Bahraini Dinar|BD|BH|Middle East|0.376
OMR|Omani Rial|OMR|OM|Middle East|0.385
JOD|Jordanian Dinar|JD|JO|Middle East|0.709
ILS|Israeli New Shekel|₪|IL|Middle East|3.3
IRR|Iranian Rial|IRR|IR|Middle East|42000
IQD|Iraqi Dinar|IQD|IQ|Middle East|1310
LBP|Lebanese Pound|L£|LB|Middle East|89500
YER|Yemeni Rial|YER|YE|Middle East|535
ZAR|South African Rand|R|ZA|Africa|17.3
EGP|Egyptian Pound|E£|EG|Africa|47.5
NGN|Nigerian Naira|₦|NG|Africa|1500
KES|Kenyan Shilling|KSh|KE|Africa|129
GHS|Ghanaian Cedi|GH₵|GH|Africa|11
MAD|Moroccan Dirham|MAD|MA|Africa|9.2
TND|Tunisian Dinar|DT|TN|Africa|2.95
DZD|Algerian Dinar|DA|DZ|Africa|130
LYD|Libyan Dinar|LD|LY|Africa|5.45
ETB|Ethiopian Birr|Br|ET|Africa|150
TZS|Tanzanian Shilling|TSh|TZ|Africa|2450
UGX|Ugandan Shilling|USh|UG|Africa|3500
RWF|Rwandan Franc|FRw|RW|Africa|1450
XOF|West African CFA Franc|CFA|SN|Africa|565
XAF|Central African CFA Franc|FCFA|CM|Africa|565
ZMW|Zambian Kwacha|ZK|ZM|Africa|23
MWK|Malawian Kwacha|MK|MW|Africa|1735
MZN|Mozambican Metical|MT|MZ|Africa|64
AOA|Angolan Kwanza|Kz|AO|Africa|912
BWP|Botswana Pula|P|BW|Africa|13.4
NAD|Namibian Dollar|N$|NA|Africa|17.3
SZL|Swazi Lilangeni|E|SZ|Africa|17.3
LSL|Lesotho Loti|L|LS|Africa|17.3
MUR|Mauritian Rupee|Rs|MU|Africa|45.5
SCR|Seychellois Rupee|Rs|SC|Africa|14.5
MGA|Malagasy Ariary|Ar|MG|Africa|4500
CDF|Congolese Franc|FC|CD|Africa|2150
GMD|Gambian Dalasi|D|GM|Africa|72
GNF|Guinean Franc|FG|GN|Africa|8700
SLE|Sierra Leonean Leone|Le|SL|Africa|23
LRD|Liberian Dollar|L$|LR|Africa|183
SDG|Sudanese Pound|SDG|SD|Africa|600
SOS|Somali Shilling|Sh|SO|Africa|571
DJF|Djiboutian Franc|Fdj|DJ|Africa|177.7
ERN|Eritrean Nakfa|Nfk|ER|Africa|15
BIF|Burundian Franc|FBu|BI|Africa|2950
CVE|Cape Verdean Escudo|CVE|CV|Africa|95
MRU|Mauritanian Ouguiya|UM|MR|Africa|40
STN|Sao Tome and Principe Dobra|Db|ST|Africa|21
KMF|Comorian Franc|CF|KM|Africa|425
ZWG|Zimbabwe Gold|ZiG|ZW|Africa|26.5
SSP|South Sudanese Pound|SSP|SS|Africa|4500
JPY|Japanese Yen|¥|JP|Asia|150
CNY|Chinese Yuan|¥|CN|Asia|7.1
HKD|Hong Kong Dollar|HK$|HK|Asia|7.78
TWD|New Taiwan Dollar|NT$|TW|Asia|31
KRW|South Korean Won|₩|KR|Asia|1450
KPW|North Korean Won|₩|KP|Asia|900
INR|Indian Rupee|₹|IN|Asia|88
PKR|Pakistani Rupee|₨|PK|Asia|282
BDT|Bangladeshi Taka|Tk|BD|Asia|122
LKR|Sri Lankan Rupee|Rs|LK|Asia|303
NPR|Nepalese Rupee|Rs|NP|Asia|141
BTN|Bhutanese Ngultrum|Nu|BT|Asia|88
MVR|Maldivian Rufiyaa|Rf|MV|Asia|15.4
AFN|Afghan Afghani|AFN|AF|Asia|67
THB|Thai Baht|฿|TH|Asia|32.5
VND|Vietnamese Dong|₫|VN|Asia|26300
IDR|Indonesian Rupiah|Rp|ID|Asia|16600
MYR|Malaysian Ringgit|RM|MY|Asia|4.2
SGD|Singapore Dollar|S$|SG|Asia|1.30
PHP|Philippine Peso|₱|PH|Asia|58.5
BND|Brunei Dollar|B$|BN|Asia|1.30
KHR|Cambodian Riel|KHR|KH|Asia|4020
LAK|Lao Kip|₭|LA|Asia|21700
MMK|Myanmar Kyat|K|MM|Asia|2100
MNT|Mongolian Tugrik|₮|MN|Asia|3600
KZT|Kazakhstani Tenge|₸|KZ|Asia|520
UZS|Uzbekistani Som|soum|UZ|Asia|12000
KGS|Kyrgyzstani Som|KGS|KG|Asia|87.5
TJS|Tajikistani Somoni|SM|TJ|Asia|9.2
TMT|Turkmenistani Manat|m|TM|Asia|3.5
MOP|Macanese Pataca|MOP$|MO|Asia|8.0
AUD|Australian Dollar|A$|AU|Oceania|1.52
NZD|New Zealand Dollar|NZ$|NZ|Oceania|1.74
FJD|Fijian Dollar|FJ$|FJ|Oceania|2.28
PGK|Papua New Guinean Kina|K|PG|Oceania|4.2
WST|Samoan Tala|T|WS|Oceania|2.8
TOP|Tongan Paanga|T$|TO|Oceania|2.4
VUV|Vanuatu Vatu|VT|VU|Oceania|120
SBD|Solomon Islands Dollar|SI$|SB|Oceania|8.3
XPF|CFP Franc|₣|PF|Oceania|103`;

const ZERO = new Set(['JPY', 'KRW', 'VND', 'CLP', 'PYG', 'UGX', 'RWF', 'XOF', 'XAF', 'KMF', 'GNF', 'BIF', 'DJF', 'VUV', 'XPF', 'ISK']);
const THREE = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND', 'LYD', 'IQD']);

export const BUNDLED_AT = Date.parse('2025-10-01T00:00:00Z');
export const REGIONS = ['Americas', 'Europe', 'Middle East', 'Africa', 'Asia', 'Oceania'];

export const CURRENCIES = RAW.split('\n').map((line) => {
  const [code, name, symbol, country, region, rate] = line.split('|');
  return { code, name, symbol, country, region, rate: Number(rate), decimals: ZERO.has(code) ? 0 : THREE.has(code) ? 3 : 2 };
});
export const CODES = new Set(CURRENCIES.map((c) => c.code));
export const BY_CODE = Object.fromEntries(CURRENCIES.map((c) => [c.code, c]));
export const DEFAULT_RATES = Object.fromEntries(CURRENCIES.map((c) => [c.code, c.rate]));

export function getCurrency(code) {
  return BY_CODE[code] || { code, name: code, symbol: code, country: '--', region: 'Other', rate: 1, decimals: 2 };
}
