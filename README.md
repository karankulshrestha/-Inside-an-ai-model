# Inside an AI model

A free website that shows how a language model is built, from collecting text to answering your question. You walk through 14 stations in 3D, and each one explains a single step in plain words. You do not need any background.

**Open it here: https://karankulshrestha.github.io/-Inside-an-ai-model/**

[![A short preview of the trailer](screenshots/trailer.gif)](inside-an-ai-model-trailer.mp4)

[Watch the full trailer with sound](inside-an-ai-model-trailer.mp4) (35 seconds)

## How it works

Every station has a scene you can look around and a short explanation in three parts. If you want to go deeper, open "More detail". Words you may not know are explained in the glossary.

![The Distillation station, where a large model teaches a smaller one](screenshots/distillation.png)

The colours mean the same thing everywhere:

* **Blue** is data, such as words and documents.
* **Green** is the model and good results.
* **Red** is mistakes and anything that gets rejected.

![The Data Collection station, where text from many sources is checked and stored](screenshots/data-collection.png)

## Try it yourself

Each station also has a small exercise. You can split your own sentence into tokens, teach a tiny model one word, or find out how much memory a model needs.

![An exercise where you teach the model to finish a sentence](screenshots/try-it.png)

## The 14 stations

1. **Data Collection**: gather a lot of text
2. **Data Processing**: remove copies, spam and private details
3. **Tokenization**: turn words into numbers
4. **Model Architecture**: look inside the layers
5. **GPU Infrastructure**: share the work between thousands of chips
6. **Pretraining**: guess the next word, correct, repeat
7. **Fine-Tuning**: learn to answer questions
8. **Reinforcement Learning**: reward the better answers
9. **Distillation**: let a big model teach a small one
10. **Evaluation and Safety**: test what it can do and where it fails
11. **Compression**: make it smaller
12. **Inference**: write an answer, one word at a time
13. **Deployment**: serve many people at once
14. **Continuous Improvement**: use what was learned for the next version

![The map, with all 14 stations in a circle](screenshots/map.png)

## Controls

| What you want | How to do it |
| :- | :- |
| Look around | Move the mouse |
| Turn the scene | Drag |
| Zoom | Scroll, or pinch on a phone |
| Read about an object | Click it |
| Change station | Left and right arrow keys |
| Pause | Space |
| Hide or show the notes | N |
| Reset the view | V |
| Open the map | M |
| Open the glossary | G |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/karankulshrestha/-Inside-an-ai-model.git inside-an-ai-model
cd inside-an-ai-model
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

The site is made with React, Three.js and TypeScript. The explanations are in `src/data/content.ts`, and each 3D scene has its own file in `src/three/stages`.

## Where the facts come from

The example throughout is DeepSeek, because its makers published how their models were trained.

* [DeepSeek-V3 report](https://arxiv.org/abs/2412.19437)
* [DeepSeek-R1 report](https://arxiv.org/abs/2501.12948)
* [DeepSeek-V2 report](https://arxiv.org/abs/2405.04434)

Some numbers are simplified for teaching, and the site says so where that is the case.

This is an independent project and is not connected to DeepSeek.
