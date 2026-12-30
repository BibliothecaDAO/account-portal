import{j as e}from"./iframe-DHc8uDuj.js";import{T as l,a as n,b as a,c as s}from"./tabs-0nL1x3MB.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BDfZUhXD.js";import"./index-Dq24W0mW.js";import"./index-BTsvhLFl.js";const u={title:"UI/Tabs",component:l},t={render:()=>e.jsxs(l,{defaultValue:"stake",className:"max-w-md",children:[e.jsxs(n,{children:[e.jsx(a,{value:"stake",children:"Stake"}),e.jsx(a,{value:"rewards",children:"Rewards"}),e.jsx(a,{value:"activity",children:"Activity"})]}),e.jsx(s,{value:"stake",className:"text-sm",children:"Lock LORDS for up to four years."}),e.jsx(s,{value:"rewards",className:"text-sm",children:"Claim weekly rewards."}),e.jsx(s,{value:"activity",className:"text-sm",children:"Recent lock activity."})]})},r={render:()=>e.jsxs(l,{defaultValue:"all",children:[e.jsxs(n,{variant:"line",children:[e.jsx(a,{value:"all",children:"All"}),e.jsx(a,{value:"active",children:"Active"}),e.jsx(a,{value:"closed",children:"Closed"})]}),e.jsx(s,{value:"all",className:"text-sm",children:"All proposals"}),e.jsx(s,{value:"active",className:"text-sm",children:"Active proposals"}),e.jsx(s,{value:"closed",className:"text-sm",children:"Closed proposals"})]})},v=["Default","Line"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <Tabs defaultValue="stake" className="max-w-md">
      <TabsList>
        <TabsTrigger value="stake">Stake</TabsTrigger>
        <TabsTrigger value="rewards">Rewards</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="stake" className="text-sm">
        Lock LORDS for up to four years.
      </TabsContent>
      <TabsContent value="rewards" className="text-sm">
        Claim weekly rewards.
      </TabsContent>
      <TabsContent value="activity" className="text-sm">
        Recent lock activity.
      </TabsContent>
    </Tabs>
}`,...t.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <Tabs defaultValue="all">
      <TabsList variant="line">
        <TabsTrigger value="all">All</TabsTrigger>
        <TabsTrigger value="active">Active</TabsTrigger>
        <TabsTrigger value="closed">Closed</TabsTrigger>
      </TabsList>
      <TabsContent value="all" className="text-sm">All proposals</TabsContent>
      <TabsContent value="active" className="text-sm">Active proposals</TabsContent>
      <TabsContent value="closed" className="text-sm">Closed proposals</TabsContent>
    </Tabs>
}`,...r.parameters?.docs?.source}}};export{t as Default,r as Line,v as __namedExportsOrder,u as default};
