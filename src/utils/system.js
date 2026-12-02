export const DevTypeOptions = [
  { id: 0, name: '未知' },
  { id: 1, name: '中继' },
  { id: 2, name: '热点' },
  { id: 3, name: 'APP' },
  { id: 4, name: 'WEB' },
]

//1-99为硬件设备，100-199为软件 APP，200-299为服务器端
export const DevModelOptions = [
  //1-99为硬件设备，100-199为软件 APP，200-299为服务器端
  { id: 0, name: '未知' },
  { id: 1, name: 'NRL-2100' },
  { id: 2, name: 'NRL-2200' },
  { id: 3, name: 'NRL-2300' },
  // { id: 4, name: 'win-PC' },
  // { id: 5, name: 'IOS' },
  // { id: 6, name: 'Android' },
  { id: 7, name: '树莓派' },
  { id: 8, name: 'NRL-2600' },
  { id: 9, name: 'NRL-3188' },
  { id: 10, name: 'NRL-7100' },
  { id: 11, name: 'NRL-FT891' },
  { id: 12, name: 'NRL-TS480' },
  { id: 13, name: 'NRL-IC2720' },
  { id: 14, name: 'NRL-IC2730' },
  { id: 15, name: 'NRL-FT7900' },
  { id: 16, name: 'NRL-V71/D710' },
  { id: 17, name: 'NRL-3100' },
  { id: 18, name: 'NRL-8100-HF' },
  { id: 19, name: 'NRL-DR-635' },
  { id: 20, name: 'FTM-300D' },
  { id: 21, name: 'FTM-400D' },
  { id: 22, name: 'NRL-ESP32' },
  { id: 23, name: 'MMDVM' },
  { id: 24, name: 'W801S' },
  { id: 25, name: '4G便携' },
  { id: 26, name: '董哥定制便携' },
  { id: 28, name: '即时通9000' },
  { id: 29, name: 'NRL-TK90' },
  { id: 30, name: 'NRL-M802' },
  { id: 31, name: 'NRL-ICOM-F8101' },
  { id: 32, name: '旋转器RC-3040S' },
  { id: 33, name: 'DTRC APP' },
  { id: 35, name: 'NRL-3188P' },
  { id: 36, name: 'NRL-2700-HF-HOST' },
  { id: 37, name: 'NRL-2700-HF-PANEL' },
  { id: 50, name: '海能达中继' },
  { id: 55, name: 'NRL-ESP32' },

  //BG4SF作品
  { id: 86, name: 'BG4SF-Cottell' }, //开拓者
  { id: 68, name: 'BG4SF-Zeenow' }, //指南者
  { id: 88, name: 'BG4SF-Leapower' }, //领跑者

  //BA4QAO作品
  { id: 60, name: 'BA4QAO-ESP32' },

  //BD4VKI作品
  { id: 66, name: 'BD4VKI-ESP32' },

  //BI4UMD作品
  { id: 70, name: 'BI4UMD-ESP32' },

  //BG4QG作品
  { id: 80, name: 'BG4QG-ESP32' },

  //BH6BBH作品
  { id: 90, name: 'BH6BBH-ESP32' },

  //BH4TIH公网对讲
  { id: 99, name: 'BH4TIH-ESP32' },

  //软件端
  { id: 100, name: 'NRL-微信小程序' },
  { id: 101, name: 'NRL-73HAM安卓' },
  { id: 102, name: 'NR工具集-IOS' },
  { id: 103, name: 'NRL-Win' },
  { id: 105, name: 'NRL-浏览器' },
  { id: 106, name: 'NRL-救援-ios' },
  { id: 107, name: 'NRL-互联安卓' },
  { id: 108, name: 'NRL-Win-BD4VKI' },
  { id: 109, name: 'NRL-win-BG5FOX' },
  { id: 111, name: 'NRL-BH6BBH' },
  { id: 119, name: 'NRL-73HAM Pro 安卓' },

  //服务器端

  { id: 200, name: 'NRL-Server' },
  { id: 201, name: 'NRL-会议' },
  { id: 202, name: 'NRL-BM' },
  // { id: 221, name: 'BG4SF-FormatConversion-1' },//221和222的数据包长度互转160-500
  // { id: 222, name: 'BG4SF-FormatConversion-2' },//221和222的数据包长度互转160-500
  { id: 250, name: 'NRL-保姆' },
  { id: 255, name: 'NRL-全网互连' },
]

// 连接的射频设备类型：  0:无连接， 1,内置1W模块，2，内置2W模块，3，外接moto3188，4,moto3688, 5，外接yaesu，6，外接，icom，7，外接其它
export const DevRFtypeOptions = [
  { id: 0, name: '无射频' },
  { id: 1, name: '1W模块' },
  { id: 2, name: '2W模块' },
  { id: 3, name: 'Moto3188/3688' },
  { id: 5, name: 'Yaesu' },
  { id: 6, name: 'ICOM' },
  { id: 7, name: '其它' },
]

export const groupTypeOptions = [
  { id: 0, name: '公共房间' },
  { id: 1, name: '中继互联' },
  { id: 2, name: '设备互联' },
  // { id: 3, name: '守听' },
  { id: 4, name: '数模互联' },
  { id: 5, name: '俱乐部' },
  { id: 6, name: '车友会' },
  { id: 7, name: '会议组' },
  { id: 8, name: '私密房间' },
  { id: 100, name: '其他' },
]

export const DevStatusOptions = [
  // { id: 0, name: '正常' },
  { id: 1, name: '禁收' },
  { id: 2, name: '禁发' },
  // { id: 3, name: '双禁' },
  // { id: 4, name: '透明' }
]

export const WeekOptions = [
  { id: 1, name: '星期一' },
  { id: 2, name: '星期二' },
  { id: 3, name: '星期三' },
  { id: 4, name: '星期四' },
  { id: 5, name: '星期五' },
  { id: 6, name: '星期六' },
  { id: 0, name: '星期日' },
]

// 物理机，虚拟机，树莓派等
export const ServerTypeOptions = [
  { id: 1, name: '专用服务器' },
  { id: 2, name: '普通PC' },
  { id: 3, name: '小主机' },
  { id: 4, name: '树莓派等开发板' },
  { id: 5, name: '自建虚拟机' },
  { id: 6, name: '阿里云' },
  { id: 7, name: '腾讯云' },
  { id: 8, name: '华为云' },
]

export const ATREADMEOptions = {
  'AT+1W_FREQ': '1W射频模块参数 见模块手册',
  'AT+1W_MIC': '1W模块麦克风增益 见模块手册',
  'AT+1W_VOL': '1W模块音量 见模块手册',
  'AT+ADD_D': '添加尾音 必须5位数  00000-65000 单位5ms',
  'AT+AMSG': 'APRS消息内容 最长64字节',
  'AT+APRS': 'APRS开关 ON 或 OFF',
  'AT+A_IP': 'APRS服务器地址或者域名 IP格式必须3位数',
  'AT+BAT': '电池电量修正 +255 或 -255 ',
  'AT+CALL': '呼号 最多6位',
  'AT+DCD': 'DCD模式 MANUAL SQL_LO SQL_HI DISABLE VOX',
  'AT+DEL_D': '消除中继尾音 必须5位数 00000-65000 单位5ms',
  'AT+DHCP': 'DHCP开关 ON 或 OFF',
  'AT+DNS': 'DNS服务器地址 格式必须3位数',
  'AT+DUPLEX': '双工模式 ON 或 OFF',
  'AT+D_ID': '目标设备CPU序列号  8位',
  'AT+D_IP': '目标IP/域名 IP格式必须3位数',
  'AT+D_PORT': '目标端口 必须5位数',
  'AT+D_SN': '目标序列号 6位',
  'AT+FILTER': '过滤器 对方设备编号 000-255',
  'AT+GATEWAY': '网关 格式必须3位数',
  'AT+IP': '本机IP 格式必须3位数',
  'AT+LCD_TIME': '屏幕熄灭时间 000-255 单位秒',
  'AT+LOGO': 'OLED 开机LOGO',
  'AT+LOOP': '音频脱网环路测试',
  'AT+MASK': '子网掩码 IP格式必须3位数',
  'AT+PHY': 'MAC地址 固定 无法修改',
  'AT+PTT_EN': 'PTT使能 ENABLE 或 DISABLE',
  'AT+PTT_IO': 'PTT电平 H 或 L',
  'AT+PTT_RES': '使能YAESU 或MOTO PTT下拉电阻',
  'AT+PW': '功率 H 或 L',
  'AT+SQL_TIME': '接收超时时间 000-255 单位秒',
  'AT+SSID': 'SSID  必须3位数000-255',
  'AT+S_ID': '源设备CPU序列号 8位',
  'AT+S_PORT': '源端口 必须5位数',
  'AT+S_SN': '源序列号 6位',
  'AT+VOX_D': 'VOX延迟断开时间 必须5位数，单位5ms',
  'AT+WDJD': 'APRS坐标值  格式 3118.55N/12018.00EI',
  'AT+PREW': '上一首',
  'AT+NEXT': '下一首',
  'AT+VOLUME': '音量 0-100',
  'AT+PAUSE': '暂停',
  'AT+PLAY': '播放',
  'AT+STOP': '停止',
  'AT+REPEAT': '重复',
  'AT+PLAY_ID': '播放ID',
}

import { AT_FIRMWARE_README_OPTIONS } from '@/utils/at-firmware'

Object.assign(ATREADMEOptions, AT_FIRMWARE_README_OPTIONS)
