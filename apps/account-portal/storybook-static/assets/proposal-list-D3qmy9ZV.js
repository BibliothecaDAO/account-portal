import{j as i,c as O,r as V,aC as ke,L as Ae,K as Fe,M as G,$ as A,a0 as x,aD as Ee,aE as S,aF as ce,aG as $e,aH as Ce}from"./iframe-DHc8uDuj.js";import{B as b}from"./button-B1MglrMM.js";import{c as U}from"./react-start-C-w_3gp2.js";import{c as qe}from"./index-DVKmYji8.js";import{P as ue}from"./index-CQTNeCOg.js";import"./use-starknet-wallet-CUQ6QlIN.js";import{B as Ie}from"./badge-CgPsyEoN.js";import{c as $}from"./createLucideIcon-O-blzslT.js";import{D as Oe,b as Le,c as Ve,d as Ue,e as We,X as le,f as ze}from"./dialog-qzSpnaSO.js";import{I as Be}from"./input-BDxG82EH.js";import{L as D}from"./label-CruB8_KF.js";import{R as Qe,a as C}from"./radio-group-CuoO3bWY.js";import{C as de}from"./check-FR4MjtrW.js";import{a as pe}from"./media-GDjfUUT-.js";const He=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]],me=$("circle-check",He);const Xe=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M8 12h8",key:"1wcyev"}]],Ye=$("circle-minus",Xe);const Je=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m15 9-6 6",key:"1uzhvr"}],["path",{d:"m9 9 6 6",key:"z0biqf"}]],fe=$("circle-x",Je);const Ge=[["path",{d:"M12 6v6l4 2",key:"mmk7yg"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]],Ke=$("clock",Ge);var _=(e=>(e[e.Against=0]="Against",e[e.For=1]="For",e[e.Abstain=2]="Abstain",e))(_||{});const R=43200,K=1440,Z=Symbol.for("constructDateFrom");function W(e,t){return typeof e=="function"?e(t):e&&typeof e=="object"&&Z in e?e[Z](t):e instanceof Date?new e.constructor(t):new Date(t)}function y(e,t){return W(e,e)}let Ze={};function et(){return Ze}function ee(e){const t=y(e),n=new Date(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate(),t.getHours(),t.getMinutes(),t.getSeconds(),t.getMilliseconds()));return n.setUTCFullYear(t.getFullYear()),+e-+n}function z(e,...t){const n=W.bind(null,t.find(r=>typeof r=="object"));return t.map(n)}function k(e,t){const n=+y(e)-+y(t);return n<0?-1:n>0?1:n}function tt(e){return W(e,Date.now())}function nt(e,t,n){const[r,s]=z(n?.in,e,t),c=r.getFullYear()-s.getFullYear(),u=r.getMonth()-s.getMonth();return c*12+u}function rt(e){return t=>{const n=Math.trunc,r=n(t);return r===0?0:r}}function ot(e,t){return+y(e)-+y(t)}function st(e,t){const n=y(e);return n.setHours(23,59,59,999),n}function at(e,t){const n=y(e),r=n.getMonth();return n.setFullYear(n.getFullYear(),r+1,0),n.setHours(23,59,59,999),n}function it(e,t){const n=y(e);return+st(n)==+at(n)}function ct(e,t,n){const[r,s,c]=z(n?.in,e,e,t),u=k(s,c),a=Math.abs(nt(s,c));if(a<1)return 0;s.getMonth()===1&&s.getDate()>27&&s.setDate(30),s.setMonth(s.getMonth()-u*a);let l=k(s,c)===-u;it(r)&&a===1&&k(r,c)===1&&(l=!1);const d=u*(a-+l);return d===0?0:d}function ut(e,t,n){const r=ot(e,t)/1e3;return rt()(r)}const lt={lessThanXSeconds:{one:"less than a second",other:"less than {{count}} seconds"},xSeconds:{one:"1 second",other:"{{count}} seconds"},halfAMinute:"half a minute",lessThanXMinutes:{one:"less than a minute",other:"less than {{count}} minutes"},xMinutes:{one:"1 minute",other:"{{count}} minutes"},aboutXHours:{one:"about 1 hour",other:"about {{count}} hours"},xHours:{one:"1 hour",other:"{{count}} hours"},xDays:{one:"1 day",other:"{{count}} days"},aboutXWeeks:{one:"about 1 week",other:"about {{count}} weeks"},xWeeks:{one:"1 week",other:"{{count}} weeks"},aboutXMonths:{one:"about 1 month",other:"about {{count}} months"},xMonths:{one:"1 month",other:"{{count}} months"},aboutXYears:{one:"about 1 year",other:"about {{count}} years"},xYears:{one:"1 year",other:"{{count}} years"},overXYears:{one:"over 1 year",other:"over {{count}} years"},almostXYears:{one:"almost 1 year",other:"almost {{count}} years"}},dt=(e,t,n)=>{let r;const s=lt[e];return typeof s=="string"?r=s:t===1?r=s.one:r=s.other.replace("{{count}}",t.toString()),n?.addSuffix?n.comparison&&n.comparison>0?"in "+r:r+" ago":r};function q(e){return(t={})=>{const n=t.width?String(t.width):e.defaultWidth;return e.formats[n]||e.formats[e.defaultWidth]}}const pt={full:"EEEE, MMMM do, y",long:"MMMM do, y",medium:"MMM d, y",short:"MM/dd/yyyy"},mt={full:"h:mm:ss a zzzz",long:"h:mm:ss a z",medium:"h:mm:ss a",short:"h:mm a"},ft={full:"{{date}} 'at' {{time}}",long:"{{date}} 'at' {{time}}",medium:"{{date}}, {{time}}",short:"{{date}}, {{time}}"},ht={date:q({formats:pt,defaultWidth:"full"}),time:q({formats:mt,defaultWidth:"full"}),dateTime:q({formats:ft,defaultWidth:"full"})},yt={lastWeek:"'last' eeee 'at' p",yesterday:"'yesterday at' p",today:"'today at' p",tomorrow:"'tomorrow at' p",nextWeek:"eeee 'at' p",other:"P"},gt=(e,t,n,r)=>yt[e];function w(e){return(t,n)=>{const r=n?.context?String(n.context):"standalone";let s;if(r==="formatting"&&e.formattingValues){const u=e.defaultFormattingWidth||e.defaultWidth,a=n?.width?String(n.width):u;s=e.formattingValues[a]||e.formattingValues[u]}else{const u=e.defaultWidth,a=n?.width?String(n.width):e.defaultWidth;s=e.values[a]||e.values[u]}const c=e.argumentCallback?e.argumentCallback(t):t;return s[c]}}const _t={narrow:["B","A"],abbreviated:["BC","AD"],wide:["Before Christ","Anno Domini"]},xt={narrow:["1","2","3","4"],abbreviated:["Q1","Q2","Q3","Q4"],wide:["1st quarter","2nd quarter","3rd quarter","4th quarter"]},bt={narrow:["J","F","M","A","M","J","J","A","S","O","N","D"],abbreviated:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],wide:["January","February","March","April","May","June","July","August","September","October","November","December"]},vt={narrow:["S","M","T","W","T","F","S"],short:["Su","Mo","Tu","We","Th","Fr","Sa"],abbreviated:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],wide:["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]},wt={narrow:{am:"a",pm:"p",midnight:"mi",noon:"n",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},abbreviated:{am:"AM",pm:"PM",midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},wide:{am:"a.m.",pm:"p.m.",midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"}},Pt={narrow:{am:"a",pm:"p",midnight:"mi",noon:"n",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"},abbreviated:{am:"AM",pm:"PM",midnight:"midnight",noon:"noon",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"},wide:{am:"a.m.",pm:"p.m.",midnight:"midnight",noon:"noon",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"}},Nt=(e,t)=>{const n=Number(e),r=n%100;if(r>20||r<10)switch(r%10){case 1:return n+"st";case 2:return n+"nd";case 3:return n+"rd"}return n+"th"},St={ordinalNumber:Nt,era:w({values:_t,defaultWidth:"wide"}),quarter:w({values:xt,defaultWidth:"wide",argumentCallback:e=>e-1}),month:w({values:bt,defaultWidth:"wide"}),day:w({values:vt,defaultWidth:"wide"}),dayPeriod:w({values:wt,defaultWidth:"wide",formattingValues:Pt,defaultFormattingWidth:"wide"})};function P(e){return(t,n={})=>{const r=n.width,s=r&&e.matchPatterns[r]||e.matchPatterns[e.defaultMatchWidth],c=t.match(s);if(!c)return null;const u=c[0],a=r&&e.parsePatterns[r]||e.parsePatterns[e.defaultParseWidth],l=Array.isArray(a)?jt(a,m=>m.test(u)):Tt(a,m=>m.test(u));let d;d=e.valueCallback?e.valueCallback(l):l,d=n.valueCallback?n.valueCallback(d):d;const o=t.slice(u.length);return{value:d,rest:o}}}function Tt(e,t){for(const n in e)if(Object.prototype.hasOwnProperty.call(e,n)&&t(e[n]))return n}function jt(e,t){for(let n=0;n<e.length;n++)if(t(e[n]))return n}function Dt(e){return(t,n={})=>{const r=t.match(e.matchPattern);if(!r)return null;const s=r[0],c=t.match(e.parsePattern);if(!c)return null;let u=e.valueCallback?e.valueCallback(c[0]):c[0];u=n.valueCallback?n.valueCallback(u):u;const a=t.slice(s.length);return{value:u,rest:a}}}const Rt=/^(\d+)(th|st|nd|rd)?/i,Mt=/\d+/i,kt={narrow:/^(b|a)/i,abbreviated:/^(b\.?\s?c\.?|b\.?\s?c\.?\s?e\.?|a\.?\s?d\.?|c\.?\s?e\.?)/i,wide:/^(before christ|before common era|anno domini|common era)/i},At={any:[/^b/i,/^(a|c)/i]},Ft={narrow:/^[1234]/i,abbreviated:/^q[1234]/i,wide:/^[1234](th|st|nd|rd)? quarter/i},Et={any:[/1/i,/2/i,/3/i,/4/i]},$t={narrow:/^[jfmasond]/i,abbreviated:/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,wide:/^(january|february|march|april|may|june|july|august|september|october|november|december)/i},Ct={narrow:[/^j/i,/^f/i,/^m/i,/^a/i,/^m/i,/^j/i,/^j/i,/^a/i,/^s/i,/^o/i,/^n/i,/^d/i],any:[/^ja/i,/^f/i,/^mar/i,/^ap/i,/^may/i,/^jun/i,/^jul/i,/^au/i,/^s/i,/^o/i,/^n/i,/^d/i]},qt={narrow:/^[smtwf]/i,short:/^(su|mo|tu|we|th|fr|sa)/i,abbreviated:/^(sun|mon|tue|wed|thu|fri|sat)/i,wide:/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/i},It={narrow:[/^s/i,/^m/i,/^t/i,/^w/i,/^t/i,/^f/i,/^s/i],any:[/^su/i,/^m/i,/^tu/i,/^w/i,/^th/i,/^f/i,/^sa/i]},Ot={narrow:/^(a|p|mi|n|(in the|at) (morning|afternoon|evening|night))/i,any:/^([ap]\.?\s?m\.?|midnight|noon|(in the|at) (morning|afternoon|evening|night))/i},Lt={any:{am:/^a/i,pm:/^p/i,midnight:/^mi/i,noon:/^no/i,morning:/morning/i,afternoon:/afternoon/i,evening:/evening/i,night:/night/i}},Vt={ordinalNumber:Dt({matchPattern:Rt,parsePattern:Mt,valueCallback:e=>parseInt(e,10)}),era:P({matchPatterns:kt,defaultMatchWidth:"wide",parsePatterns:At,defaultParseWidth:"any"}),quarter:P({matchPatterns:Ft,defaultMatchWidth:"wide",parsePatterns:Et,defaultParseWidth:"any",valueCallback:e=>e+1}),month:P({matchPatterns:$t,defaultMatchWidth:"wide",parsePatterns:Ct,defaultParseWidth:"any"}),day:P({matchPatterns:qt,defaultMatchWidth:"wide",parsePatterns:It,defaultParseWidth:"any"}),dayPeriod:P({matchPatterns:Ot,defaultMatchWidth:"any",parsePatterns:Lt,defaultParseWidth:"any"})},Ut={code:"en-US",formatDistance:dt,formatLong:ht,formatRelative:gt,localize:St,match:Vt,options:{weekStartsOn:0,firstWeekContainsDate:1}};function Wt(e,t,n){const r=et(),s=n?.locale??r.locale??Ut,c=2520,u=k(e,t);if(isNaN(u))throw new RangeError("Invalid time value");const a=Object.assign({},n,{addSuffix:n?.addSuffix,comparison:u}),[l,d]=z(n?.in,...u>0?[t,e]:[e,t]),o=ut(d,l),m=(ee(d)-ee(l))/1e3,p=Math.round((o-m)/60);let f;if(p<2)return p===0?s.formatDistance("lessThanXMinutes",1,a):s.formatDistance("xMinutes",p,a);if(p<45)return s.formatDistance("xMinutes",p,a);if(p<90)return s.formatDistance("aboutXHours",1,a);if(p<K){const h=Math.round(p/60);return s.formatDistance("aboutXHours",h,a)}else{if(p<c)return s.formatDistance("xDays",1,a);if(p<R){const h=Math.round(p/K);return s.formatDistance("xDays",h,a)}else if(p<R*2)return f=Math.round(p/R),s.formatDistance("aboutXMonths",f,a)}if(f=ct(d,l),f<12){const h=Math.round(p/R);return s.formatDistance("xMonths",h,a)}else{const h=f%12,v=Math.trunc(f/12);return h<3?s.formatDistance("aboutXYears",v,a):h<9?s.formatDistance("overXYears",v,a):s.formatDistance("almostXYears",v+1,a)}}function zt(e,t){return Wt(e,tt(e),t)}const te=1500;function he(e){return e.max_end*1e3>Date.now()}function Bt(e){if(he(e))return{label:"Active",className:"border-primary text-primary",icon:Ke};const t=e.scores_total??0;return t>=te&&Number(e.scores_1??0)>Number(e.scores_2??0)?{label:"Passed",className:"border-success text-success",icon:me}:t<te?{label:"Quorum not met",className:"border-border-strong text-muted-foreground",icon:fe}:{label:"Failed",className:"border-destructive text-destructive",icon:Ye}}function ye({status:e,className:t}){const n=e.icon;return i.jsxs(Ie,{variant:"outline",className:O(e.className,t),children:[i.jsx(n,{}),e.label]})}ye.__docgenInfo={description:"",methods:[],displayName:"ProposalStatusBadge",props:{status:{required:!0,tsType:{name:"ProposalStatus"},description:""},className:{required:!1,tsType:{name:"string"},description:""}}};var B="Progress",Q=100,[Qt]=qe(B),[Ht,Xt]=Qt(B),ge=V.forwardRef((e,t)=>{const{__scopeProgress:n,value:r=null,max:s,getValueLabel:c=Yt,...u}=e;(s||s===0)&&!ne(s)&&console.error(Jt(`${s}`,"Progress"));const a=ne(s)?s:Q;r!==null&&!re(r,a)&&console.error(Gt(`${r}`,"Progress"));const l=re(r,a)?r:null,d=F(l)?c(l,a):void 0;return i.jsx(Ht,{scope:n,value:l,max:a,children:i.jsx(ue.div,{"aria-valuemax":a,"aria-valuemin":0,"aria-valuenow":F(l)?l:void 0,"aria-valuetext":d,role:"progressbar","data-state":be(l,a),"data-value":l??void 0,"data-max":a,...u,ref:t})})});ge.displayName=B;var _e="ProgressIndicator",xe=V.forwardRef((e,t)=>{const{__scopeProgress:n,...r}=e,s=Xt(_e,n);return i.jsx(ue.div,{"data-state":be(s.value,s.max),"data-value":s.value??void 0,"data-max":s.max,...r,ref:t})});xe.displayName=_e;function Yt(e,t){return`${Math.round(e/t*100)}%`}function be(e,t){return e==null?"indeterminate":e===t?"complete":"loading"}function F(e){return typeof e=="number"}function ne(e){return F(e)&&!isNaN(e)&&e>0}function re(e,t){return F(e)&&!isNaN(e)&&e<=t&&e>=0}function Jt(e,t){return`Invalid prop \`max\` of value \`${e}\` supplied to \`${t}\`. Only numbers greater than 0 are valid max values. Defaulting to \`${Q}\`.`}function Gt(e,t){return`Invalid prop \`value\` of value \`${e}\` supplied to \`${t}\`. The \`value\` prop must be:
  - a positive number
  - less than the value passed to \`max\` (or ${Q} if no \`max\` prop is set)
  - \`null\` or \`undefined\` if the progress is indeterminate.

Defaulting to \`null\`.`}var ve=ge,Kt=xe;const H=V.forwardRef(({className:e,value:t,max:n,indicatorColor:r,...s},c)=>{const u=typeof n=="number"&&Number.isFinite(n)&&n>0?n:100,a=typeof t=="number"&&Number.isFinite(t)?Math.min(Math.max(t,0),u):0,l=a/u*100;return i.jsx(ve,{ref:c,className:O("bg-primary/20 relative h-2 w-full overflow-hidden rounded-full",e),value:a,max:u,...s,children:i.jsx(Kt,{className:O("h-full w-full flex-1 transition-all",r??"bg-primary"),style:{transform:`translateX(-${100-l}%)`}})})});H.displayName=ve.displayName;H.__docgenInfo={description:"",methods:[],props:{indicatorColor:{required:!1,tsType:{name:"string"},description:""}}};var g={};const Zt=/"(?:_|\\u0{2}5[Ff]){2}(?:p|\\u0{2}70)(?:r|\\u0{2}72)(?:o|\\u0{2}6[Ff])(?:t|\\u0{2}74)(?:o|\\u0{2}6[Ff])(?:_|\\u0{2}5[Ff]){2}"\s*:/,en=/"(?:c|\\u0063)(?:o|\\u006[Ff])(?:n|\\u006[Ee])(?:s|\\u0073)(?:t|\\u0074)(?:r|\\u0072)(?:u|\\u0075)(?:c|\\u0063)(?:t|\\u0074)(?:o|\\u006[Ff])(?:r|\\u0072)"\s*:/,tn=/^\s*["[{]|^\s*-?\d{1,16}(\.\d{1,17})?([Ee][+-]?\d+)?\s*$/;function nn(e,t){if(e==="__proto__"||e==="constructor"&&t&&typeof t=="object"&&"prototype"in t){rn(e);return}return t}function rn(e){console.warn(`[destr] Dropping "${e}" key to prevent prototype pollution.`)}function on(e,t={}){if(typeof e!="string")return e;if(e[0]==='"'&&e[e.length-1]==='"'&&e.indexOf("\\")===-1)return e.slice(1,-1);const n=e.trim();if(n.length<=9)switch(n.toLowerCase()){case"true":return!0;case"false":return!1;case"undefined":return;case"null":return null;case"nan":return Number.NaN;case"infinity":return Number.POSITIVE_INFINITY;case"-infinity":return Number.NEGATIVE_INFINITY}if(!tn.test(e)){if(t.strict)throw new SyntaxError("[destr] Invalid JSON");return e}try{if(Zt.test(e)||en.test(e)){if(t.strict)throw new Error("[destr] Possible prototype pollution");return JSON.parse(e,nn)}return JSON.parse(e)}catch(r){if(t.strict)throw r;return e}}const sn=/#/g,an=/&/g,cn=/\//g,un=/=/g,X=/\+/g,ln=/%5e/gi,dn=/%60/gi,pn=/%7c/gi,mn=/%20/gi;function fn(e){return encodeURI(""+e).replace(pn,"|")}function L(e){return fn(typeof e=="string"?e:JSON.stringify(e)).replace(X,"%2B").replace(mn,"+").replace(sn,"%23").replace(an,"%26").replace(dn,"`").replace(ln,"^").replace(cn,"%2F")}function I(e){return L(e).replace(un,"%3D")}function we(e=""){try{return decodeURIComponent(""+e)}catch{return""+e}}function hn(e){return we(e.replace(X," "))}function yn(e){return we(e.replace(X," "))}function gn(e=""){const t=Object.create(null);e[0]==="?"&&(e=e.slice(1));for(const n of e.split("&")){const r=n.match(/([^=]+)=?(.*)/)||[];if(r.length<2)continue;const s=hn(r[1]);if(s==="__proto__"||s==="constructor")continue;const c=yn(r[2]||"");t[s]===void 0?t[s]=c:Array.isArray(t[s])?t[s].push(c):t[s]=[t[s],c]}return t}function _n(e,t){return(typeof t=="number"||typeof t=="boolean")&&(t=String(t)),t?Array.isArray(t)?t.map(n=>`${I(e)}=${L(n)}`).join("&"):`${I(e)}=${L(t)}`:I(e)}function xn(e){return Object.keys(e).filter(t=>e[t]!==void 0).map(t=>_n(t,e[t])).filter(Boolean).join("&")}const bn=/^[\s\w\0+.-]{2,}:([/\\]{1,2})/,vn=/^[\s\w\0+.-]{2,}:([/\\]{2})?/,wn=/^([/\\]\s*){2,}[^/\\]/,Pn=/^\.?\//;function Pe(e,t={}){return typeof t=="boolean"&&(t={acceptRelative:t}),t.strict?bn.test(e):vn.test(e)||(t.acceptRelative?wn.test(e):!1)}function Nn(e="",t){return e.endsWith("/")}function Sn(e="",t){return(Nn(e)?e.slice(0,-1):e)||"/"}function Tn(e="",t){return e.endsWith("/")?e:e+"/"}function jn(e,t){if(Rn(t)||Pe(e))return e;const n=Sn(t);if(e.startsWith(n)){const r=e[n.length];if(!r||r==="/"||r==="?")return e}return kn(n,e)}function Dn(e,t){const n=An(e),r={...gn(n.search),...t};return n.search=xn(r),Fn(n)}function Rn(e){return!e||e==="/"}function Mn(e){return e&&e!=="/"}function kn(e,...t){let n=e||"";for(const r of t.filter(s=>Mn(s)))if(n){const s=r.replace(Pn,"");n=Tn(n)+s}else n=r;return n}const Ne=Symbol.for("ufo:protocolRelative");function An(e="",t){const n=e.match(/^[\s\0]*(blob:|data:|javascript:|vbscript:)(.*)/i);if(n){const[,m,p=""]=n;return{protocol:m.toLowerCase(),pathname:p,href:m+p,auth:"",host:"",search:"",hash:""}}if(!Pe(e,{acceptRelative:!0}))return oe(e);const[,r="",s,c=""]=e.replace(/\\/g,"/").match(/^[\s\0]*([\w+.-]{2,}:)?\/\/([^/@]+@)?(.*)/)||[];let[,u="",a=""]=c.match(/([^#/?]*)(.*)?/)||[];r==="file:"&&(a=a.replace(/\/(?=[A-Za-z]:)/,""));const{pathname:l,search:d,hash:o}=oe(a);return{protocol:r.toLowerCase(),auth:s?s.slice(0,Math.max(0,s.length-1)):"",host:u,pathname:l,search:d,hash:o,[Ne]:!r}}function oe(e=""){const[t="",n="",r=""]=(e.match(/([^#?]*)(\?[^#]*)?(#.*)?/)||[]).splice(1);return{pathname:t,search:n,hash:r}}function Fn(e){const t=e.pathname||"",n=e.search?(e.search.startsWith("?")?"":"?")+e.search:"",r=e.hash||"",s=e.auth?e.auth+"@":"",c=e.host||"";return(e.protocol||e[Ne]?(e.protocol||"")+"//":"")+s+c+t+n+r}class Se extends Error{constructor(t,n){super(t,n),this.name="FetchError",n?.cause&&!this.cause&&(this.cause=n.cause)}}function Te(e){const t=e.error?.message||e.error?.toString()||"",n=e.request?.method||e.options?.method||"GET",r=e.request?.url||String(e.request)||"/",s=`[${n}] ${JSON.stringify(r)}`,c=e.response?`${e.response.status} ${e.response.statusText}`:"<no response>",u=`${s}: ${c}${t?` ${t}`:""}`,a=new Se(u,e.error?{cause:e.error}:void 0);for(const l of["request","options","response"])Object.defineProperty(a,l,{get(){return e[l]}});for(const[l,d]of[["data","_data"],["status","status"],["statusCode","status"],["statusText","statusText"],["statusMessage","statusText"]])Object.defineProperty(a,l,{get(){return e.response&&e.response[d]}});return a}const En=new Set(Object.freeze(["PATCH","POST","PUT","DELETE"]));function se(e="GET"){return En.has(e.toUpperCase())}function $n(e){if(e===void 0)return!1;const t=typeof e;return t==="string"||t==="number"||t==="boolean"||t===null?!0:t!=="object"?!1:Array.isArray(e)?!0:e.buffer||e instanceof FormData||e instanceof URLSearchParams?!1:e.constructor&&e.constructor.name==="Object"||typeof e.toJSON=="function"}const Cn=new Set(["image/svg","application/xml","application/xhtml","application/html"]),qn=/^application\/(?:[\w!#$%&*.^`~-]*\+)?json(;.+)?$/i;function In(e=""){if(!e)return"json";const t=e.split(";").shift()||"";return qn.test(t)?"json":t==="text/event-stream"?"stream":Cn.has(t)||t.startsWith("text/")?"text":"blob"}function On(e,t,n,r){const s=Ln(t?.headers??e?.headers,n?.headers,r);let c;return(n?.query||n?.params||t?.params||t?.query)&&(c={...n?.params,...n?.query,...t?.params,...t?.query}),{...n,...t,query:c,params:c,headers:s}}function Ln(e,t,n){if(!t)return new n(e);const r=new n(t);if(e)for(const[s,c]of Symbol.iterator in e||Array.isArray(e)?e:new n(e))r.set(s,c);return r}async function M(e,t){if(t)if(Array.isArray(t))for(const n of t)await n(e);else await t(e)}const Vn=new Set([408,409,425,429,500,502,503,504]),Un=new Set([101,204,205,304]);function Y(e={}){const{fetch:t=globalThis.fetch,Headers:n=globalThis.Headers,AbortController:r=globalThis.AbortController}=e;async function s(a){const l=a.error&&a.error.name==="AbortError"&&!a.options.timeout||!1;if(a.options.retry!==!1&&!l){let o;typeof a.options.retry=="number"?o=a.options.retry:o=se(a.options.method)?0:1;const m=a.response&&a.response.status||500;if(o>0&&(Array.isArray(a.options.retryStatusCodes)?a.options.retryStatusCodes.includes(m):Vn.has(m))){const p=typeof a.options.retryDelay=="function"?a.options.retryDelay(a):a.options.retryDelay||0;return p>0&&await new Promise(f=>setTimeout(f,p)),c(a.request,{...a.options,retry:o-1})}}const d=Te(a);throw Error.captureStackTrace&&Error.captureStackTrace(d,c),d}const c=async function(l,d={}){const o={request:l,options:On(l,d,e.defaults,n),response:void 0,error:void 0};if(o.options.method&&(o.options.method=o.options.method.toUpperCase()),o.options.onRequest&&(await M(o,o.options.onRequest),o.options.headers instanceof n||(o.options.headers=new n(o.options.headers||{}))),typeof o.request=="string"&&(o.options.baseURL&&(o.request=jn(o.request,o.options.baseURL)),o.options.query&&(o.request=Dn(o.request,o.options.query),delete o.options.query),"query"in o.options&&delete o.options.query,"params"in o.options&&delete o.options.params),o.options.body&&se(o.options.method))if($n(o.options.body)){const f=o.options.headers.get("content-type");typeof o.options.body!="string"&&(o.options.body=f==="application/x-www-form-urlencoded"?new URLSearchParams(o.options.body).toString():JSON.stringify(o.options.body)),f||o.options.headers.set("content-type","application/json"),o.options.headers.has("accept")||o.options.headers.set("accept","application/json")}else("pipeTo"in o.options.body&&typeof o.options.body.pipeTo=="function"||typeof o.options.body.pipe=="function")&&("duplex"in o.options||(o.options.duplex="half"));let m;if(!o.options.signal&&o.options.timeout){const f=new r;m=setTimeout(()=>{const h=new Error("[TimeoutError]: The operation was aborted due to timeout");h.name="TimeoutError",h.code=23,f.abort(h)},o.options.timeout),o.options.signal=f.signal}try{o.response=await t(o.request,o.options)}catch(f){return o.error=f,o.options.onRequestError&&await M(o,o.options.onRequestError),await s(o)}finally{m&&clearTimeout(m)}if((o.response.body||o.response._bodyInit)&&!Un.has(o.response.status)&&o.options.method!=="HEAD"){const f=(o.options.parseResponse?"json":o.options.responseType)||In(o.response.headers.get("content-type")||"");switch(f){case"json":{const h=await o.response.text(),v=o.options.parseResponse||on;o.response._data=v(h);break}case"stream":{o.response._data=o.response.body||o.response._bodyInit;break}default:o.response._data=await o.response[f]()}}return o.options.onResponse&&await M(o,o.options.onResponse),!o.options.ignoreResponseError&&o.response.status>=400&&o.response.status<600?(o.options.onResponseError&&await M(o,o.options.onResponseError),await s(o)):o.response},u=async function(l,d){return(await c(l,d))._data};return u.raw=c,u.native=(...a)=>t(...a),u.create=(a={},l={})=>Y({...e,...l,defaults:{...e.defaults,...l.defaults,...a}}),u}const E=(function(){if(typeof globalThis<"u")return globalThis;if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("unable to locate global object")})(),je=E.fetch?(...e)=>E.fetch(...e):()=>Promise.reject(new Error("[ofetch] global.fetch is not supported!")),De=E.Headers,Re=E.AbortController,Me=Y({fetch:je,Headers:De,AbortController:Re}),Wn=Me,zn=Object.freeze(Object.defineProperty({__proto__:null,$fetch:Wn,AbortController:Re,FetchError:Se,Headers:De,createFetch:Y,createFetchError:Te,fetch:je,ofetch:Me},Symbol.toStringTag,{value:"Module"})),Bn=ke(zn);var N={},ae;function Qn(){return ae||(ae=1,Object.defineProperty(N,"__esModule",{value:!0}),N.STATUS_CODE=void 0,N.STATUS_CODE={100:"Continue",101:"Switching Protocols",102:"Processing",200:"OK",201:"Created",202:"Accepted",203:"Non-Authoritative Information",204:"No Content",205:"Reset Content",206:"Partial Content",207:"Multi-Status",300:"Multiple Choices",301:"Moved Permanently",302:"Moved Temporarily",303:"See Other",304:"Not Modified",305:"Use Proxy",307:"Temporary Redirect",400:"Bad Request",401:"Unauthorized",402:"Payment Required",403:"Forbidden",404:"Not Found",405:"Method Not Allowed",406:"Not Acceptable",407:"Proxy Authentication Required",408:"Request Time-out",409:"Conflict",410:"Gone",411:"Length Required",412:"Precondition Failed",413:"Request Entity Too Large",414:"Request-URI Too Large",415:"Unsupported Media Type",416:"Requested Range Not Satisfiable",417:"Expectation Failed",418:"I'm a teapot",422:"Unprocessable Entity",423:"Locked",424:"Failed Dependency",425:"Unordered Collection",426:"Upgrade Required",428:"Precondition Required",429:"Too Many Requests",431:"Request Header Fields Too Large",500:"Internal Server Error",501:"Not Implemented",502:"Bad Gateway",503:"Service Unavailable",504:"Gateway Time-out",505:"HTTP Version Not Supported",506:"Variant Also Negotiates",507:"Insufficient Storage",509:"Bandwidth Limit Exceeded",510:"Not Extended",511:"Network Authentication Required"}),N}var ie;function Hn(){if(ie)return g;ie=1,Object.defineProperty(g,"__esModule",{value:!0}),g.upload=g.pin=void 0;const e=Bn,t=Qn(),n=2e4,r={retry:2,retryDelay:500,retryStatusCodes:[504]},s="https://pineapple.fyi",c="ipfs",u=["ipfs","swarm"];function a(o,m=s,p={}){const f={method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},body:{jsonrpc:"2.0",method:"pin",params:o,protocol:p.protocol||c,id:null},timeout:n};return d(m,f)}g.pin=a;function l(o,m=`${s}/upload`){return d(m,{method:"POST",body:o,timeout:n})}g.upload=l;async function d(o,m){if(m.body?.protocol&&!u.includes(m.body.protocol))return Promise.reject({error:{code:400,message:`Invalid protocol: ${m.body.protocol}.`}});try{return(await(0,e.ofetch)(o,{...r,...m})).result}catch(p){return Promise.reject({error:p.data?.error||{code:p.status||0,message:p.statusText||t.STATUS_CODE[p.status]||"Network error"}})}}return g}Hn();function Xn({onChoose:e}){return i.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[i.jsxs(b,{onClick:()=>e?.(_.For),variant:"outline",size:"sm",className:"text-success",children:[i.jsx(de,{}),"For"]}),i.jsxs(b,{onClick:()=>e?.(_.Against),variant:"outline",size:"sm",className:"text-destructive",children:[i.jsx(le,{}),"Against"]}),i.jsxs(b,{onClick:()=>e?.(_.Abstain),variant:"outline",size:"sm",children:[i.jsx(pe,{}),"Abstain"]})]})}function Yn({open:e,onOpenChange:t,proposalTitle:n,selectedChoice:r,onChoiceChange:s,reason:c,onReasonChange:u,isSubmitting:a=!1,onSubmit:l}){return i.jsx(Oe,{open:e,onOpenChange:t,children:i.jsxs(Le,{className:"sm:max-w-[425px]",children:[i.jsxs(Ve,{children:[i.jsx(Ue,{children:"Confirm Your Vote"}),i.jsx(We,{children:i.jsxs("span",{className:"break-words",children:["You are voting on: ",n]})})]}),i.jsxs("div",{className:"grid gap-4 py-4",children:[i.jsxs(Qe,{value:r?.toString(),onValueChange:d=>s?.(Number(d)),className:"grid grid-cols-1 gap-1 sm:grid-cols-3 sm:gap-4",children:[i.jsxs("div",{className:"flex items-center space-x-2",children:[i.jsx(C,{value:_.For.toString(),id:"vote-for",className:"text-success"}),i.jsxs(D,{htmlFor:"vote-for",className:"text-success flex items-center",children:[i.jsx(de,{className:"mr-1 h-4 w-4"})," For"]})]}),i.jsxs("div",{className:"flex items-center space-x-2",children:[i.jsx(C,{value:_.Against.toString(),id:"vote-against",className:"text-destructive"}),i.jsxs(D,{htmlFor:"vote-against",className:"text-destructive flex items-center",children:[i.jsx(le,{className:"mr-1 h-4 w-4"})," Against"]})]}),i.jsxs("div",{className:"flex items-center space-x-2",children:[i.jsx(C,{value:_.Abstain.toString(),id:"vote-abstain",className:"text-muted-foreground"}),i.jsxs(D,{htmlFor:"vote-abstain",className:"text-muted-foreground flex items-center",children:[i.jsx(pe,{className:"mr-1 h-4 w-4"})," Abstain"]})]})]}),i.jsxs("div",{className:"grid gap-2",children:[i.jsx(D,{htmlFor:"vote-reason",children:"Reason (optional)"}),i.jsx(Be,{id:"vote-reason",value:c,onChange:d=>u?.(d.target.value)})]})]}),i.jsxs(ze,{className:"gap-2",children:[i.jsx(b,{onClick:()=>t?.(!1),variant:"outline",children:"Cancel"}),i.jsx(b,{onClick:l,disabled:a,children:a?"Submitting…":"Submit Vote"})]})]})})}Xn.__docgenInfo={description:"The three labeled vote buttons, in the order For, Against, Abstain.",methods:[],displayName:"ProposalVoteButtons",props:{onChoose:{required:!1,tsType:{name:"signature",type:"function",raw:"(choice: Choice) => void",signature:{arguments:[{type:{name:"Choice"},name:"choice"}],return:{name:"void"}}},description:""}}};Yn.__docgenInfo={description:"",methods:[],displayName:"ProposalVoteDialog",props:{open:{required:!0,tsType:{name:"boolean"},description:""},onOpenChange:{required:!1,tsType:{name:"signature",type:"function",raw:"(open: boolean) => void",signature:{arguments:[{type:{name:"boolean"},name:"open"}],return:{name:"void"}}},description:""},proposalTitle:{required:!0,tsType:{name:"string"},description:""},selectedChoice:{required:!0,tsType:{name:"union",raw:"Choice | null",elements:[{name:"Choice"},{name:"null"}]},description:""},onChoiceChange:{required:!1,tsType:{name:"signature",type:"function",raw:"(choice: Choice) => void",signature:{arguments:[{type:{name:"Choice"},name:"choice"}],return:{name:"void"}}},description:""},reason:{required:!0,tsType:{name:"string"},description:""},onReasonChange:{required:!1,tsType:{name:"signature",type:"function",raw:"(reason: string) => void",signature:{arguments:[{type:{name:"string"},name:"reason"}],return:{name:"void"}}},description:""},isSubmitting:{required:!1,tsType:{name:"boolean"},description:"",defaultValue:{value:"false",computed:!1}},onSubmit:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};function Jn(e){const t=e.toString();return t.startsWith("0x")?`#${t.slice(2,7)}`:[46,59].includes(t.length)?`#${t.slice(-5)}`:`#${t}`}function Gn({voteChoice:e}){return e==4?null:e===1?i.jsxs("span",{className:"text-success flex items-center gap-1.5",children:["Delegate: ",i.jsx(me,{className:"size-4"})," For"]}):e===3?i.jsxs("span",{className:"text-destructive flex items-center gap-1.5",children:["Delegate: ",i.jsx(fe,{className:"size-4"})," Against"]}):i.jsx("span",{children:"Delegate did not vote"})}function Kn({proposal:e,authorName:t,voteChoice:n,voteAction:r}){const s=he(e),c=Number(e.scores_total),u=Number(e.scores_1),a=c>0?u/c*100:0,l=Bt(e);return i.jsxs("div",{className:"flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4",children:[i.jsxs(Ae,{to:"/proposal/$id",params:{id:e.proposal_id.toString()},className:"group min-w-0 flex-1 space-y-1.5",children:[i.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[i.jsx(ye,{status:l}),i.jsx("span",{className:"realm-chip text-muted-foreground",children:Jn(e.proposal_id)})]}),i.jsx("h3",{className:"group-hover:text-primary line-clamp-2 font-sans text-lg leading-6 font-semibold break-words normal-case transition-colors",children:e.metadata?.title??`Proposal #${e.id}`}),i.jsxs("div",{className:"text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm",children:[i.jsxs("span",{className:"min-w-0 truncate",children:["by ",t||Fe(e.author.id)]}),i.jsxs("span",{children:[G(e.vote_count,0)," voters"]}),i.jsxs("span",{children:[G(c,0)," votes"]}),i.jsxs("span",{children:[zt(e.max_end*1e3)," ",s?"left":"ago"]})]})]}),s?i.jsx("div",{className:"shrink-0",children:r}):i.jsxs("div",{className:"flex shrink-0 flex-col gap-2 sm:items-end",children:[i.jsxs("div",{className:"flex w-full items-center gap-2 sm:w-auto",children:[i.jsx(H,{value:a,"aria-label":`${Math.round(a)}% voted for`,className:"bg-destructive/60 w-full sm:w-32",indicatorColor:"bg-success"}),i.jsxs("span",{className:"text-muted-foreground text-sm whitespace-nowrap",children:[Math.round(a),"% for"]})]}),i.jsx("div",{className:"text-muted-foreground flex min-h-5 items-center text-sm",children:i.jsx(Gn,{voteChoice:n})})]})]})}Kn.__docgenInfo={description:"Presentational proposal row. `voteAction` is rendered while voting is open.",methods:[],displayName:"ProposalRow",props:{proposal:{required:!0,tsType:{name:"intersection",raw:`Pick<
  Proposal,
  | "id"
  | "proposal_id"
  | "max_end"
  | "vote_count"
  | "scores_total"
  | "scores_1"
  | "scores_2"
  | "scores_3"
> & { metadata?: { title?: string | null } | null; author: { id: string } }`,elements:[{name:"Pick",elements:[{name:"Proposal"},{name:"union",raw:`| "id"
| "proposal_id"
| "max_end"
| "vote_count"
| "scores_total"
| "scores_1"
| "scores_2"
| "scores_3"`,elements:[{name:"literal",value:'"id"'},{name:"literal",value:'"proposal_id"'},{name:"literal",value:'"max_end"'},{name:"literal",value:'"vote_count"'},{name:"literal",value:'"scores_total"'},{name:"literal",value:'"scores_1"'},{name:"literal",value:'"scores_2"'},{name:"literal",value:'"scores_3"'}]}],raw:`Pick<
  Proposal,
  | "id"
  | "proposal_id"
  | "max_end"
  | "vote_count"
  | "scores_total"
  | "scores_1"
  | "scores_2"
  | "scores_3"
>`},{name:"signature",type:"object",raw:"{ metadata?: { title?: string | null } | null; author: { id: string } }",signature:{properties:[{key:"metadata",value:{name:"union",raw:"{ title?: string | null } | null",elements:[{name:"signature",type:"object",raw:"{ title?: string | null }",signature:{properties:[{key:"title",value:{name:"union",raw:"string | null",elements:[{name:"string"},{name:"null"}],required:!1}}]}},{name:"null"}],required:!1}},{key:"author",value:{name:"signature",type:"object",raw:"{ id: string }",signature:{properties:[{key:"id",value:{name:"string",required:!0}}]},required:!0}}]}}]},description:""},authorName:{required:!1,tsType:{name:"string"},description:""},voteChoice:{required:!1,tsType:{name:"number"},description:""},voteAction:{required:!1,tsType:{name:"ReactNode"},description:""}}};class T extends String{constructor(t,n){super(t),this.value=t,this.__meta__=n}__apiType;toString(){return this.value}}const Zn=new T(`
    fragment proposalFields on Proposal {
  id
  proposal_id
  space {
    id
    controller
    authenticators
    metadata {
      id
      name
      avatar
      voting_power_symbol
      treasuries
      executors
      executors_types
      executors_strategies {
        id
        address
        destination_address
        type
        treasury_chain
        treasury
      }
    }
    strategies_parsed_metadata {
      index
      data {
        id
        name
        description
        decimals
        symbol
        token
        payload
      }
    }
  }
  author {
    id
    address_type
  }
  quorum
  execution_hash
  metadata {
    id
    title
    body
    discussion
    execution
    choices
    labels
  }
  start
  min_end
  max_end
  snapshot
  scores_1
  scores_2
  scores_3
  scores_total
  execution_time
  execution_strategy
  execution_strategy_type
  execution_destination
  timelock_veto_guardian
  strategies_indices
  strategies
  strategies_params
  created
  edited
  tx
  execution_tx
  veto_tx
  vote_count
  executed
  vetoed
  completed
  cancelled
}
    `,{fragmentName:"proposalFields"}),er=new T(`
    fragment voteFields on Vote {
  id
  voter {
    id
  }
  space {
    id
  }
  metadata {
    reason
  }
  proposal
  choice
  vp
  created
  tx
}
    `,{fragmentName:"voteFields"}),tr=new T(`
    query Proposal($id: String!) {
  proposal(id: $id) {
    ...proposalFields
  }
}
    fragment proposalFields on Proposal {
  id
  proposal_id
  space {
    id
    controller
    authenticators
    metadata {
      id
      name
      avatar
      voting_power_symbol
      treasuries
      executors
      executors_types
      executors_strategies {
        id
        address
        destination_address
        type
        treasury_chain
        treasury
      }
    }
    strategies_parsed_metadata {
      index
      data {
        id
        name
        description
        decimals
        symbol
        token
        payload
      }
    }
  }
  author {
    id
    address_type
  }
  quorum
  execution_hash
  metadata {
    id
    title
    body
    discussion
    execution
    choices
    labels
  }
  start
  min_end
  max_end
  snapshot
  scores_1
  scores_2
  scores_3
  scores_total
  execution_time
  execution_strategy
  execution_strategy_type
  execution_destination
  timelock_veto_guardian
  strategies_indices
  strategies
  strategies_params
  created
  edited
  tx
  execution_tx
  veto_tx
  vote_count
  executed
  vetoed
  completed
  cancelled
}`),nr=new T(`
    query Proposals($first: Int!, $skip: Int!, $where: Proposal_filter) {
  proposals(
    first: $first
    skip: $skip
    where: $where
    orderBy: created
    orderDirection: desc
  ) {
    ...proposalFields
  }
}
    fragment proposalFields on Proposal {
  id
  proposal_id
  space {
    id
    controller
    authenticators
    metadata {
      id
      name
      avatar
      voting_power_symbol
      treasuries
      executors
      executors_types
      executors_strategies {
        id
        address
        destination_address
        type
        treasury_chain
        treasury
      }
    }
    strategies_parsed_metadata {
      index
      data {
        id
        name
        description
        decimals
        symbol
        token
        payload
      }
    }
  }
  author {
    id
    address_type
  }
  quorum
  execution_hash
  metadata {
    id
    title
    body
    discussion
    execution
    choices
    labels
  }
  start
  min_end
  max_end
  snapshot
  scores_1
  scores_2
  scores_3
  scores_total
  execution_time
  execution_strategy
  execution_strategy_type
  execution_destination
  timelock_veto_guardian
  strategies_indices
  strategies
  strategies_params
  created
  edited
  tx
  execution_tx
  veto_tx
  vote_count
  executed
  vetoed
  completed
  cancelled
}`),rr=new T(`
    query UserVotes($first: Int, $skip: Int, $spaceIds: [String], $voter: String) {
  votes(
    first: $first
    skip: $skip
    orderBy: proposal
    orderDirection: desc
    where: {space_in: $spaceIds, voter: $voter}
  ) {
    ...voteFields
  }
}
    fragment voteFields on Vote {
  id
  voter {
    id
  }
  space {
    id
  }
  metadata {
    reason
  }
  proposal
  choice
  vp
  created
  tx
}`),or={"\n  fragment proposalFields on Proposal {\n    id\n    proposal_id\n    space {\n      id\n      controller\n      authenticators\n      metadata {\n        id\n        name\n        avatar\n        voting_power_symbol\n        treasuries\n        executors\n        executors_types\n        executors_strategies {\n          id\n          address\n          destination_address\n          type\n          treasury_chain\n          treasury\n        }\n      }\n      strategies_parsed_metadata {\n        index\n        data {\n          id\n          name\n          description\n          decimals\n          symbol\n          token\n          payload\n        }\n      }\n    }\n    author {\n      id\n      address_type\n    }\n    quorum\n    execution_hash\n    metadata {\n      id\n      title\n      body\n      discussion\n      execution\n      choices\n      labels\n    }\n    start\n    min_end\n    max_end\n    snapshot\n    scores_1\n    scores_2\n    scores_3\n    scores_total\n    execution_time\n    execution_strategy\n    execution_strategy_type\n    execution_destination\n    timelock_veto_guardian\n    strategies_indices\n    strategies\n    strategies_params\n    created\n    edited\n    tx\n    execution_tx\n    veto_tx\n    vote_count\n    executed\n    vetoed\n    completed\n    cancelled\n  }\n":Zn,"\n  query Proposal($id: String!) {\n    proposal(id: $id) {\n      ...proposalFields\n    }\n  }\n":tr,"\n  query Proposals($first: Int!, $skip: Int!, $where: Proposal_filter) {\n    proposals(\n      first: $first\n      skip: $skip\n      where: $where\n      orderBy: created\n      orderDirection: desc\n    ) {\n      ...proposalFields\n    }\n  }\n":nr,"\n  fragment voteFields on Vote {\n    id\n    voter {\n      id\n    }\n    space {\n      id\n    }\n    metadata {\n      reason\n    }\n    proposal\n    choice\n    vp\n    created\n    tx\n  }\n":er,"\n  query UserVotes(\n    $first: Int\n    $skip: Int\n    $spaceIds: [String]\n    $voter: String\n  ) {\n    votes(\n      first: $first\n      skip: $skip\n      orderBy: proposal\n      orderDirection: desc\n      where: { space_in: $spaceIds, voter: $voter }\n    ) {\n      ...voteFields\n    }\n  }\n":rr};function j(e){return or[e]??{}}async function J(e,...[t]){const n=await fetch("https://api.snapshot.box",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/graphql-response+json"},body:JSON.stringify({query:e,variables:t})});if(!n.ok)throw new Error("Network response was not ok");return(await n.json()).data}function sr(e){if(!/^\d+$/.test(e))return null;const t=Number(e);return Number.isSafeInteger(t)?t:null}function ar(e){if(typeof e=="number")return Number.isSafeInteger(e)?e:null;if(typeof e!="string")return null;const t=e.trim();if(!t)return null;const r=(t.startsWith("#")?t.slice(1):t).split("/").at(-1);return r?sr(r):null}function ir(e,t){if(!e)return null;const n=ar(t);return n===null?null:`${e}/${n}`}j(`
  fragment proposalFields on Proposal {
    id
    proposal_id
    space {
      id
      controller
      authenticators
      metadata {
        id
        name
        avatar
        voting_power_symbol
        treasuries
        executors
        executors_types
        executors_strategies {
          id
          address
          destination_address
          type
          treasury_chain
          treasury
        }
      }
      strategies_parsed_metadata {
        index
        data {
          id
          name
          description
          decimals
          symbol
          token
          payload
        }
      }
    }
    author {
      id
      address_type
    }
    quorum
    execution_hash
    metadata {
      id
      title
      body
      discussion
      execution
      choices
      labels
    }
    start
    min_end
    max_end
    snapshot
    scores_1
    scores_2
    scores_3
    scores_total
    execution_time
    execution_strategy
    execution_strategy_type
    execution_destination
    timelock_veto_guardian
    strategies_indices
    strategies
    strategies_params
    created
    edited
    tx
    execution_tx
    veto_tx
    vote_count
    executed
    vetoed
    completed
    cancelled
  }
`);const cr=j(`
  query Proposal($id: String!) {
    proposal(id: $id) {
      ...proposalFields
    }
  }
`),ur=j(`
  query Proposals($first: Int!, $skip: Int!, $where: Proposal_filter) {
    proposals(
      first: $first
      skip: $skip
      where: $where
      orderBy: created
      orderDirection: desc
    ) {
      ...proposalFields
    }
  }
`),lr=A({spaceIds:ce(x()),limit:S().min(1),skip:S().min(0).default(0),current:S(),filters:A({state:Ee(["any","active","pending","closed"]).optional(),labels:x().array().optional()}).optional(),searchQuery:x().default("")});U().inputValidator(e=>lr.parse(e)).handler(async e=>{const{spaceIds:t,limit:n,skip:r,searchQuery:s}=e.data;return await J(ur,{first:n,skip:r,where:{space_in:t,cancelled:!1,metadata_:{title_contains_nocase:s}}})});const dr=A({id:x()});U().inputValidator(e=>dr.parse(e)).handler(async e=>{const{id:t}=e.data,n=ir($e[Ce],t);return n?await J(cr,{id:n}):{proposal:null}});j(`
  fragment voteFields on Vote {
    id
    voter {
      id
    }
    space {
      id
    }
    metadata {
      reason
    }
    proposal
    choice
    vp
    created
    tx
  }
`);const pr=j(`
  query UserVotes(
    $first: Int
    $skip: Int
    $spaceIds: [String]
    $voter: String
  ) {
    votes(
      first: $first
      skip: $skip
      orderBy: proposal
      orderDirection: desc
      where: { space_in: $spaceIds, voter: $voter }
    ) {
      ...voteFields
    }
  }
`),mr=A({spaceIds:ce(x()).min(1),voter:x(),limit:S().min(1),skip:S().min(0).default(0)});U().inputValidator(e=>mr.parse(e)).handler(async e=>{const{spaceIds:t,limit:n,skip:r,voter:s}=e.data;return await J(pr,{first:n,skip:r,spaceIds:t,voter:s})});function fr(){return i.jsx("p",{className:"text-muted-foreground py-8 text-center text-sm",children:"No proposals yet."})}function hr({onRetry:e}){return i.jsxs("div",{className:"flex flex-col items-center gap-3 py-8 text-center",children:[i.jsx("p",{className:"text-muted-foreground text-sm",children:"Proposals could not be loaded."}),i.jsx(b,{variant:"outline",size:"sm",onClick:e,children:"Try again"})]})}fr.__docgenInfo={description:"",methods:[],displayName:"ProposalListEmpty"};hr.__docgenInfo={description:"",methods:[],displayName:"ProposalListFailed",props:{onRetry:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};export{me as C,fr as P,hr as a,ye as b,fe as c,Ye as d,Yn as e,zt as f,Bt as g,_ as h,Jn as i,Xn as j,Kn as k};
