import{j as e,L as F}from"./iframe-DHc8uDuj.js";import{P as Z}from"./page-container-NQrVSBz3.js";import{P as ee}from"./page-header-DBpUGCeJ.js";import{B as V}from"./button-B1MglrMM.js";import{S as d}from"./section-card-BUc6NiwP.js";import{S as ae,h as se,f as W}from"./claim-read-8k4w4j2k.js";import{S as $,a as J,O as oe,R as ie}from"./realm-card-twFrNxs4.js";import{M as de}from"./metric-card-BKX-CD4K.js";import{S as i}from"./skeleton-D_DkRq2w.js";import{D as me,V as ce,a as re}from"./delegate-row-skeleton-BO7Amrtt.js";import{P as ue,a as pe}from"./proposal-list-D3qmy9ZV.js";import{P as ge}from"./plus-D2rEKbYX.js";import{G as te}from"./gavel-D_z_IRUE.js";function Q({to:a,title:s,description:t,claimable:r,isClaiming:n,onClaim:l}){return e.jsxs("div",{className:"realm-subtle-panel flex flex-wrap items-center justify-between gap-3 rounded-md p-3",children:[e.jsxs(F,{to:a,className:"focus-visible:ring-ring/50 flex min-w-0 flex-[1_1_12rem] items-center gap-3 rounded-md outline-none hover:underline focus-visible:ring-[3px]",children:[e.jsx("span",{className:"bg-muted flex size-9 shrink-0 items-center justify-center rounded-md",children:e.jsx(ae,{className:"size-5"})}),e.jsxs("span",{className:"min-w-0",children:[e.jsx("span",{className:"realm-group-title block",children:s}),e.jsx("span",{className:"realm-label block",children:t})]})]}),se(r)||n?e.jsxs("div",{className:"flex shrink-0 items-center gap-3",children:[e.jsxs("span",{className:"realm-stat text-sm font-semibold",children:[W(r)," LORDS"]}),e.jsx(V,{size:"sm",onClick:l,disabled:n,children:n?"Claiming…":"Claim"})]}):e.jsx("span",{className:"text-muted-foreground text-sm",children:r.status==="read"?"Nothing to claim":r.status==="failed"?"Could not be read":W(r)})]})}function xe(a,s){const t=[a,s];return t.some(se)?"LORDS rewards ready to collect on Starknet.":t.some(r=>r.status==="failed")?"A claimable balance could not be read. Reload the page to try again.":t.every(r=>r.status==="read")?"No LORDS to collect right now.":"Claimable LORDS rewards on Starknet."}function m({realmsClaimable:a,veLordsClaimable:s,isClaimingRealms:t=!1,isClaimingVeLords:r=!1,onClaimRealms:n,onClaimVeLords:l}){return e.jsxs(d,{title:"Available claims",description:xe(a,s),contentClassName:"space-y-2",children:[e.jsx(Q,{to:"/realms/claims",title:"Realms emissions",description:"Rewards for Realms held on Starknet",claimable:a,isClaiming:t,onClaim:n}),e.jsx(Q,{to:"/velords",title:"veLORDS rewards",description:"Staking rewards from your lock",claimable:s,isClaiming:r,onClaim:l})]})}m.__docgenInfo={description:"Claimable LORDS rewards: each row links to its page and claims for itself.",methods:[],displayName:"ClaimsPanel",props:{realmsClaimable:{required:!0,tsType:{name:"ClaimRead"},description:""},veLordsClaimable:{required:!0,tsType:{name:"ClaimRead"},description:""},isClaimingRealms:{required:!1,tsType:{name:"boolean"},description:"",defaultValue:{value:"false",computed:!1}},isClaimingVeLords:{required:!1,tsType:{name:"boolean"},description:"",defaultValue:{value:"false",computed:!1}},onClaimRealms:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onClaimVeLords:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};function x({realmsL1:a,realmsL2:s,lordsL1:t,lordsL2:r,lordsStaked:n}){const l=[{label:"Realms · Ethereum",value:a,icon:e.jsx($,{})},{label:"Realms · Starknet",value:s,icon:e.jsx(J,{})},{label:"LORDS · Ethereum",value:t,icon:e.jsx($,{})},{label:"LORDS · Starknet",value:r,icon:e.jsx(J,{})},{label:"LORDS staked",value:n,icon:e.jsx(ae,{})}];return e.jsx("section",{"aria-label":"Holdings",className:"grid grid-cols-2 gap-3 sm:gap-4 @4xl:grid-cols-5",children:l.map((o,Y)=>e.jsx(de,{label:o.label,value:o.value,icon:o.icon,className:Y===l.length-1?"col-span-2 @4xl:col-span-1":""},o.label))})}function M(){return e.jsx(x,{realmsL1:e.jsx(i,{className:"mt-1 h-7 w-12"}),realmsL2:e.jsx(i,{className:"mt-1 h-7 w-12"}),lordsL1:e.jsx(i,{className:"mt-1 h-7 w-20"}),lordsL2:e.jsx(i,{className:"mt-1 h-7 w-20"}),lordsStaked:e.jsx(i,{className:"mt-1 h-7 w-20"})})}x.__docgenInfo={description:"Holdings overview: Realms and LORDS on each chain plus LORDS staked.",methods:[],displayName:"DashboardStats",props:{realmsL1:{required:!0,tsType:{name:"ReactNode"},description:""},realmsL2:{required:!0,tsType:{name:"ReactNode"},description:""},lordsL1:{required:!0,tsType:{name:"ReactNode"},description:""},lordsL2:{required:!0,tsType:{name:"ReactNode"},description:""},lordsStaked:{required:!0,tsType:{name:"ReactNode"},description:""}}};M.__docgenInfo={description:"",methods:[],displayName:"DashboardStatsSkeleton"};function ne(){return e.jsxs(d,{title:"Governance",description:"Delegate your Realms to take part in DAO votes.",className:"h-full",contentClassName:"flex flex-col items-center justify-center gap-3 py-6 text-center",children:[e.jsx("span",{className:"bg-muted text-primary flex size-10 items-center justify-center rounded-full",children:e.jsx(ce,{className:"size-5"})}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"realm-group-title",children:"No delegate selected"}),e.jsx("p",{className:"text-muted-foreground text-sm",children:"Choose a delegate or delegate to yourself to vote."})]}),e.jsx(V,{asChild:!0,className:"w-full sm:w-auto",children:e.jsx(F,{to:"/delegate/list",children:"Choose a delegate"})})]})}function he(){return e.jsx(F,{to:"/delegate/list",className:"text-primary inline-flex min-h-6 items-center text-sm underline underline-offset-4",children:"Change delegate"})}function B({children:a}){return e.jsx(d,{title:"Your delegate",action:e.jsx(he,{}),className:"h-full",children:a})}function H(){return e.jsx(B,{children:e.jsx(me,{})})}ne.__docgenInfo={description:"Empty governance state shown when the wallet has not delegated its Realms.",methods:[],displayName:"NoDelegateCard"};B.__docgenInfo={description:"The wallet's delegate, or a placeholder in the same shape while it loads.",methods:[],displayName:"CurrentDelegatePanel",props:{children:{required:!0,tsType:{name:"ReactReactNode",raw:"React.ReactNode"},description:""}}};H.__docgenInfo={description:"",methods:[],displayName:"CurrentDelegateSkeleton"};function K({rows:a=3}){return e.jsx("div",{className:"flex flex-col",children:Array.from({length:a},(s,t)=>e.jsxs("div",{className:"space-y-2 border-b py-4 last:border-b-0",children:[e.jsx(i,{className:"h-5 w-3/4"}),e.jsx(i,{className:"h-4 w-1/2"})]},t))})}K.__docgenInfo={description:"",methods:[],displayName:"ProposalListSkeleton",props:{rows:{required:!1,tsType:{name:"number"},description:"",defaultValue:{value:"3",computed:!1}}}};const G=5,X="grid grid-cols-2 gap-3 sm:gap-4 @lg:grid-cols-3 @4xl:grid-cols-6";function c({viewState:a,tokens:s,status:t,onRetry:r}){const n=s.length-G,l=a==="ready";return e.jsx(d,{title:"Your Realms",description:l&&s.length>0?`${s.length} Realm${s.length===1?"":"s"} on Starknet`:void 0,action:l&&n>0?e.jsx(V,{asChild:!0,variant:"outline",size:"sm",children:e.jsx(F,{to:"/realms",children:"View all"})}):void 0,children:a==="loading"?e.jsx("div",{className:X,children:Array.from({length:G},(o,Y)=>e.jsx(i,{className:"aspect-square rounded-lg"},Y))}):l?s.length>0?e.jsxs("div",{className:X,children:[s.slice(0,G).map(o=>e.jsx(ie,{token:o,isGrid:!0,borderless:!0},o.token_id)),n>0&&e.jsxs(F,{to:"/realms",className:"realm-interactive-row text-muted-foreground hover:text-foreground flex flex-col items-center justify-center gap-2 rounded-lg p-4 text-sm",children:[e.jsx(ge,{className:"size-6"}),n," more"]})]}):e.jsxs("div",{className:"flex flex-col items-center gap-3 py-8 text-center",children:[e.jsx("p",{className:"realm-group-title",children:"No Realms in this wallet"}),e.jsx("p",{className:"text-muted-foreground text-sm",children:"Visit the marketplace to acquire your first Realm."}),e.jsx(V,{asChild:!0,children:e.jsxs("a",{href:"https://market.realms.world",target:"_blank",rel:"noopener noreferrer",children:[e.jsx(te,{}),"Browse marketplace"]})})]}):e.jsx(oe,{status:t,isError:a==="error",onRetry:r})})}c.__docgenInfo={description:"",methods:[],displayName:"RealmsPreview",props:{viewState:{required:!0,tsType:{name:"RealmInventoryViewState"},description:""},tokens:{required:!0,tsType:{name:"Array",elements:[{name:"RealmInventoryToken"}],raw:"RealmInventoryToken[]"},description:""},status:{required:!1,tsType:{name:"RealmOwnershipInventoryStatus"},description:""},onRetry:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};const{fn:z}=__STORYBOOK_MODULE_TEST__,u=(a,s)=>({token_id:a,metadata_status:"unavailable",metadata:JSON.stringify({name:s,description:"",image:"",attributes:[{trait_type:"Resource",value:"Wood"},{trait_type:"Resource",value:"Stone"},{trait_type:"Resource",value:"Coal"}]})}),U=[u(1,"Stolsli"),u(23,"Ilum"),u(144,"Smutmum"),u(512,"Nhalnar"),u(3324,"Azebiz"),u(4001,"Olsosi"),u(6700,"Grahbem")],A={realmsL1:3,realmsL2:U.length,lordsL1:"12.4K",lordsL2:"48.2K",lordsStaked:"124.5K"},g=a=>({status:"read",amount:BigInt(a)*10n**18n}),p={realmsClaimable:g(1284),veLordsClaimable:g(312),onClaimRealms:z(),onClaimVeLords:z()},Se={title:"Dashboard/Sections",parameters:{layout:"padded"},decorators:[a=>e.jsx("div",{className:"@container",children:e.jsx(a,{})})]},h={render:()=>e.jsx(x,{...A})},S={render:()=>e.jsx(M,{})},f={name:"Stats · LORDS reading",render:()=>e.jsx(x,{...A,lordsL1:"…",lordsL2:"…",lordsStaked:"…"})},j={name:"Stats · LORDS not read",render:()=>e.jsx(x,{...A,lordsL1:"—",lordsL2:"—",lordsStaked:"—"})},v={render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(m,{...p})})},y={render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(m,{...p,realmsClaimable:g(0),veLordsClaimable:g(0)})})},C={name:"Claims · reading",render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(m,{...p,realmsClaimable:{status:"reading"},veLordsClaimable:g(0)})})},R={name:"Claims · read failed",render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(m,{...p,realmsClaimable:g(0),veLordsClaimable:{status:"failed"}})})},N={render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(m,{...p,isClaimingRealms:!0})})},w={render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(ne,{})})},le={id:"1",user:"0x01a1b2c3d4e5f60718293a4b5c6d7e8f9012345678901234567890abcdef12",delegatedVotes:"1240",delegateProfile:{statement:"Long-time Realms holder focused on sustainable treasury management and growing Eternum."}},b={render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(B,{children:e.jsx(re,{delegate:le,name:"loaf.stark"})})})},L={render:()=>e.jsx("div",{className:"max-w-xl",children:e.jsx(H,{})})},k={render:()=>e.jsx(c,{viewState:"ready",tokens:U,status:"ready"})},D={render:()=>e.jsx(c,{viewState:"ready",tokens:[],status:"ready"})},P={render:()=>e.jsx(c,{viewState:"loading",tokens:[]})},_={render:()=>e.jsx(c,{viewState:"syncing",tokens:[],status:"syncing"})},O={render:()=>e.jsx(c,{viewState:"error",tokens:[],onRetry:z()})};function fe(){return e.jsxs(Z,{children:[e.jsx(ee,{title:"Dashboard",description:"Your Realms, LORDS, rewards and governance across Ethereum and Starknet.",actions:e.jsxs(V,{variant:"outline",size:"sm",children:[e.jsx(te,{}),"Market"]})}),e.jsx(x,{...A}),e.jsxs("div",{className:"grid grid-cols-1 gap-6 @3xl:grid-cols-2",children:[e.jsx(m,{...p}),e.jsx(B,{children:e.jsx(re,{delegate:le,name:"loaf.stark"})})]}),e.jsx(d,{title:"Recent proposals",contentClassName:"pt-0",children:e.jsx(K,{})}),e.jsx(c,{viewState:"ready",tokens:U,status:"ready"})]})}const T={render:()=>e.jsx(d,{title:"Recent proposals",contentClassName:"pt-0",children:e.jsx(ue,{})})},E={render:()=>e.jsx(d,{title:"Recent proposals",contentClassName:"pt-0",children:e.jsx(pe,{onRetry:z()})})},q={name:"Full page",parameters:{layout:"fullscreen"},render:()=>e.jsx(fe,{})},I={name:"Full page · loading",parameters:{layout:"fullscreen"},render:()=>e.jsxs(Z,{children:[e.jsx(ee,{title:"Dashboard"}),e.jsx(M,{}),e.jsxs("div",{className:"grid grid-cols-1 gap-6 @3xl:grid-cols-2",children:[e.jsx(m,{...p,realmsClaimable:{status:"reading"},veLordsClaimable:{status:"reading"}}),e.jsx(H,{})]}),e.jsx(d,{title:"Recent proposals",contentClassName:"pt-0",children:e.jsx(K,{})}),e.jsx(c,{viewState:"loading",tokens:[]})]})},je=["Stats","StatsLoading","StatsReading","StatsUnknown","Claims","ClaimsEmpty","ClaimsReading","ClaimsFailed","ClaimsSubmitting","NoDelegate","YourDelegate","YourDelegateLoading","Realms","RealmsEmpty","RealmsLoading","RealmsSyncing","RealmsError","ProposalsEmpty","ProposalsFailed","FullPage","FullPageLoading"];h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => <DashboardStats {...stats} />
}`,...h.parameters?.docs?.source}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  render: () => <DashboardStatsSkeleton />
}`,...S.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "Stats · LORDS reading",
  render: () => <DashboardStats {...stats} lordsL1="…" lordsL2="…" lordsStaked="…" />
}`,...f.parameters?.docs?.source}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "Stats · LORDS not read",
  render: () => <DashboardStats {...stats} lordsL1="—" lordsL2="—" lordsStaked="—" />
}`,...j.parameters?.docs?.source}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-xl">
      <ClaimsPanel {...claims} />
    </div>
}`,...v.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-xl">
      <ClaimsPanel {...claims} realmsClaimable={read(0)} veLordsClaimable={read(0)} />
    </div>
}`,...y.parameters?.docs?.source}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "Claims · reading",
  render: () => <div className="max-w-xl">
      <ClaimsPanel {...claims} realmsClaimable={{
      status: "reading"
    }} veLordsClaimable={read(0)} />
    </div>
}`,...C.parameters?.docs?.source}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "Claims · read failed",
  render: () => <div className="max-w-xl">
      <ClaimsPanel {...claims} realmsClaimable={read(0)} veLordsClaimable={{
      status: "failed"
    }} />
    </div>
}`,...R.parameters?.docs?.source}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-xl">
      <ClaimsPanel {...claims} isClaimingRealms />
    </div>
}`,...N.parameters?.docs?.source}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-xl">
      <NoDelegateCard />
    </div>
}`,...w.parameters?.docs?.source}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-xl">
      <CurrentDelegatePanel>
        <DelegateSummaryView delegate={currentDelegate} name="loaf.stark" />
      </CurrentDelegatePanel>
    </div>
}`,...b.parameters?.docs?.source}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-xl">
      <CurrentDelegateSkeleton />
    </div>
}`,...L.parameters?.docs?.source}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: () => <RealmsPreview viewState="ready" tokens={realms} status="ready" />
}`,...k.parameters?.docs?.source}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  render: () => <RealmsPreview viewState="ready" tokens={[]} status="ready" />
}`,...D.parameters?.docs?.source}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  render: () => <RealmsPreview viewState="loading" tokens={[]} />
}`,...P.parameters?.docs?.source}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: () => <RealmsPreview viewState="syncing" tokens={[]} status="syncing" />
}`,..._.parameters?.docs?.source}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: () => <RealmsPreview viewState="error" tokens={[]} onRetry={fn()} />
}`,...O.parameters?.docs?.source}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  render: () => <SectionCard title="Recent proposals" contentClassName="pt-0">
      <ProposalListEmpty />
    </SectionCard>
}`,...T.parameters?.docs?.source}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  render: () => <SectionCard title="Recent proposals" contentClassName="pt-0">
      <ProposalListFailed onRetry={fn()} />
    </SectionCard>
}`,...E.parameters?.docs?.source}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "Full page",
  parameters: {
    layout: "fullscreen"
  },
  render: () => <DashboardPage />
}`,...q.parameters?.docs?.source}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "Full page · loading",
  parameters: {
    layout: "fullscreen"
  },
  render: () => <PageContainer>
      <PageHeader title="Dashboard" />
      <DashboardStatsSkeleton />
      <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2">
        <ClaimsPanel {...claims} realmsClaimable={{
        status: "reading"
      }} veLordsClaimable={{
        status: "reading"
      }} />
        <CurrentDelegateSkeleton />
      </div>
      <SectionCard title="Recent proposals" contentClassName="pt-0">
        <ProposalListSkeleton />
      </SectionCard>
      <RealmsPreview viewState="loading" tokens={[]} />
    </PageContainer>
}`,...I.parameters?.docs?.source}}};const Te=Object.freeze(Object.defineProperty({__proto__:null,Claims:v,ClaimsEmpty:y,ClaimsFailed:R,ClaimsReading:C,ClaimsSubmitting:N,FullPage:q,FullPageLoading:I,NoDelegate:w,ProposalsEmpty:T,ProposalsFailed:E,Realms:k,RealmsEmpty:D,RealmsError:O,RealmsLoading:P,RealmsSyncing:_,Stats:h,StatsLoading:S,StatsReading:f,StatsUnknown:j,YourDelegate:b,YourDelegateLoading:L,__namedExportsOrder:je,default:Se},Symbol.toStringTag,{value:"Module"}));export{x as D,q as F,Te as d};
