import{j as e}from"./iframe-DHc8uDuj.js";import{B as n}from"./button-B1MglrMM.js";import{M as a}from"./metric-card-BKX-CD4K.js";import{P as l}from"./page-container-NQrVSBz3.js";import{P as o}from"./page-header-DBpUGCeJ.js";import{G as i}from"./gavel-D_z_IRUE.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CB8XLS9W.js";import"./index-BDfZUhXD.js";import"./card-DRaHAmt0.js";import"./createLucideIcon-O-blzslT.js";const f={title:"Layout/PageHeader",component:o,parameters:{layout:"fullscreen"},args:{title:"Dashboard",description:"Your Realms, LORDS, rewards and governance across Ethereum and Starknet."}},r={render:t=>e.jsx(l,{children:e.jsx(o,{...t,actions:e.jsxs(n,{variant:"outline",size:"sm",children:[e.jsx(i,{})," Market"]})})})},s={render:t=>e.jsxs(l,{children:[e.jsx(o,{...t}),e.jsxs("div",{className:"grid grid-cols-2 gap-4 lg:grid-cols-4",children:[e.jsx(a,{label:"Total locked",value:"12.4M"}),e.jsx(a,{label:"Your veLORDS",value:"124,500"}),e.jsx(a,{label:"APY",value:"18.4%",valueClassName:"text-trade-up"}),e.jsx(a,{label:"Next unlock",value:"182d"})]})]})},M=["Default","InPageShell"];r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: args => <PageContainer>
      <PageHeader {...args} actions={<Button variant="outline" size="sm">
            <Gavel /> Market
          </Button>} />
    </PageContainer>
}`,...r.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: args => <PageContainer>
      <PageHeader {...args} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard label="Total locked" value="12.4M" />
        <MetricCard label="Your veLORDS" value="124,500" />
        <MetricCard label="APY" value="18.4%" valueClassName="text-trade-up" />
        <MetricCard label="Next unlock" value="182d" />
      </div>
    </PageContainer>
}`,...s.parameters?.docs?.source}}};export{r as Default,s as InPageShell,M as __namedExportsOrder,f as default};
