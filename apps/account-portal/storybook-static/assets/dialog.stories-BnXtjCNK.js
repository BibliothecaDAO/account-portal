import{j as n}from"./iframe-DHc8uDuj.js";import{B as e}from"./button-B1MglrMM.js";import{D as o,a as r,b as l,c as s,d as c,e as d,f as g,g as D}from"./dialog-qzSpnaSO.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CB8XLS9W.js";import"./index-BDfZUhXD.js";import"./index-CA_UZWAb.js";import"./createLucideIcon-O-blzslT.js";const{expect:u,screen:w}=__STORYBOOK_MODULE_TEST__,k={title:"UI/Dialog",component:o},t={render:()=>n.jsxs(o,{children:[n.jsx(r,{asChild:!0,children:n.jsx(e,{variant:"outline",children:"Switch network"})}),n.jsxs(l,{children:[n.jsxs(s,{children:[n.jsx(c,{children:"Wrong network"}),n.jsx(d,{children:"Your wallet is connected to a different network. Switch to Starknet Mainnet to continue."})]}),n.jsxs(g,{children:[n.jsx(D,{asChild:!0,children:n.jsx(e,{variant:"outline",children:"Disconnect"})}),n.jsx(e,{children:"Switch to Mainnet"})]})]})]}),play:async({canvas:i,userEvent:a})=>{await a.click(await i.findByRole("button",{name:"Switch network"})),await u(await w.findByRole("dialog")).toBeVisible()}},C=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Switch network</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Wrong network</DialogTitle>
          <DialogDescription>
            Your wallet is connected to a different network. Switch to Starknet
            Mainnet to continue.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Disconnect</Button>
          </DialogClose>
          <Button>Switch to Mainnet</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>,
  play: async ({
    canvas,
    userEvent
  }) => {
    await userEvent.click(await canvas.findByRole("button", {
      name: "Switch network"
    }));
    await expect(await screen.findByRole("dialog")).toBeVisible();
  }
}`,...t.parameters?.docs?.source}}};export{t as Default,C as __namedExportsOrder,k as default};
