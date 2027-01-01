# API reference

Generated from the doc comments in `src/` by `npm run docs`. Don't edit by hand:
change the comment in the source and regenerate. For how the pieces fit
together, start with [architecture.md](architecture.md).

- **app**
  - [app/App.tsx](#src-app-app-tsx)
  - [app/Rail.tsx](#src-app-rail-tsx)
  - [app/TitleBar.tsx](#src-app-titlebar-tsx)
  - [app/appCommands.ts](#src-app-appcommands-ts)
  - [app/menuBar.ts](#src-app-menubar-ts)
- **app/palette**
  - [app/palette/CommandPalette.tsx](#src-app-palette-commandpalette-tsx)
  - [app/palette/paletteCommands.ts](#src-app-palette-palettecommands-ts)
  - [app/palette/paletteStore.ts](#src-app-palette-palettestore-ts)
- **app**
  - [app/saveErrorNotice.ts](#src-app-saveerrornotice-ts)
  - [app/saveOnClose.ts](#src-app-saveonclose-ts)
- **app/settings**
  - [app/settings/FoldersPanel.tsx](#src-app-settings-folderspanel-tsx)
  - [app/settings/SettingsDialog.tsx](#src-app-settings-settingsdialog-tsx)
  - [app/settings/ShortcutsSection.tsx](#src-app-settings-shortcutssection-tsx)
  - [app/settings/grants.ts](#src-app-settings-grants-ts)
- **dev**
  - [dev/bigProject.ts](#src-dev-bigproject-ts)
- **domain**
  - [domain/chapterStatus.ts](#src-domain-chapterstatus-ts)
  - [domain/images.ts](#src-domain-images-ts)
  - [domain/kinds.ts](#src-domain-kinds-ts)
  - [domain/linkKinds.ts](#src-domain-linkkinds-ts)
  - [domain/linkSteps.ts](#src-domain-linksteps-ts)
  - [domain/links.ts](#src-domain-links-ts)
  - [domain/pictures.ts](#src-domain-pictures-ts)
  - [domain/research.ts](#src-domain-research-ts)
  - [domain/series.ts](#src-domain-series-ts)
  - [domain/types.ts](#src-domain-types-ts)
- **features/about**
  - [features/about/AboutDialog.tsx](#src-features-about-aboutdialog-tsx)
  - [features/about/aboutStore.ts](#src-features-about-aboutstore-ts)
- **features/ai**
  - [features/ai/ActionsCard.tsx](#src-features-ai-actionscard-tsx)
  - [features/ai/AiPanel.tsx](#src-features-ai-aipanel-tsx)
  - [features/ai/ChatNoteLine.tsx](#src-features-ai-chatnoteline-tsx)
  - [features/ai/EditsCard.tsx](#src-features-ai-editscard-tsx)
  - [features/ai/HelpCard.tsx](#src-features-ai-helpcard-tsx)
  - [features/ai/LunarisPeek.tsx](#src-features-ai-lunarispeek-tsx)
  - [features/ai/ProviderSettings.tsx](#src-features-ai-providersettings-tsx)
  - [features/ai/SpottedNames.tsx](#src-features-ai-spottednames-tsx)
  - [features/ai/actions.ts](#src-features-ai-actions-ts)
  - [features/ai/aiStore.ts](#src-features-ai-aistore-ts)
  - [features/ai/asides.ts](#src-features-ai-asides-ts)
  - [features/ai/askRequest.ts](#src-features-ai-askrequest-ts)
  - [features/ai/chatActions.ts](#src-features-ai-chatactions-ts)
  - [features/ai/chatNote.ts](#src-features-ai-chatnote-ts)
  - [features/ai/chatTools.ts](#src-features-ai-chattools-ts)
  - [features/ai/chatWork.ts](#src-features-ai-chatwork-ts)
  - [features/ai/context/buildContext.ts](#src-features-ai-context-buildcontext-ts)
  - [features/ai/context/window.ts](#src-features-ai-context-window-ts)
  - [features/ai/edits.ts](#src-features-ai-edits-ts)
  - [features/ai/history.ts](#src-features-ai-history-ts)
  - [features/ai/placeEdits.ts](#src-features-ai-placeedits-ts)
  - [features/ai/providers/anthropic.ts](#src-features-ai-providers-anthropic-ts)
  - [features/ai/providers/index.ts](#src-features-ai-providers-index-ts)
  - [features/ai/providers/openaiCompatible.ts](#src-features-ai-providers-openaicompatible-ts)
  - [features/ai/providers/post.ts](#src-features-ai-providers-post-ts)
  - [features/ai/providers/sendGate.ts](#src-features-ai-providers-sendgate-ts)
  - [features/ai/providers/sse.ts](#src-features-ai-providers-sse-ts)
  - [features/ai/providers/thinking.ts](#src-features-ai-providers-thinking-ts)
  - [features/ai/providers/toolSupport.ts](#src-features-ai-providers-toolsupport-ts)
  - [features/ai/providers/types.ts](#src-features-ai-providers-types-ts)
  - [features/ai/references.ts](#src-features-ai-references-ts)
  - [features/ai/requests.ts](#src-features-ai-requests-ts)
  - [features/ai/runActions.ts](#src-features-ai-runactions-ts)
  - [features/ai/sendReview/SendReviewDialog.tsx](#src-features-ai-sendreview-sendreviewdialog-tsx)
  - [features/ai/sendReview/sendReviewStore.ts](#src-features-ai-sendreview-sendreviewstore-ts)
  - [features/ai/setup/ConnectOffer.tsx](#src-features-ai-setup-connectoffer-tsx)
  - [features/ai/setup/ModelSetup.tsx](#src-features-ai-setup-modelsetup-tsx)
  - [features/ai/setup/localServers.ts](#src-features-ai-setup-localservers-ts)
  - [features/ai/setup/modelAdvice.ts](#src-features-ai-setup-modeladvice-ts)
  - [features/ai/setup/modelReady.ts](#src-features-ai-setup-modelready-ts)
  - [features/ai/setup/testConnection.ts](#src-features-ai-setup-testconnection-ts)
  - [features/ai/summarize.ts](#src-features-ai-summarize-ts)
- **features/betaReaders**
  - [features/betaReaders/BetaReadersDialog.tsx](#src-features-betareaders-betareadersdialog-tsx)
  - [features/betaReaders/betaReadersStore.ts](#src-features-betareaders-betareadersstore-ts)
  - [features/betaReaders/locate.ts](#src-features-betareaders-locate-ts)
  - [features/betaReaders/placeComments.ts](#src-features-betareaders-placecomments-ts)
  - [features/betaReaders/readReturned.ts](#src-features-betareaders-readreturned-ts)
  - [features/betaReaders/trackedChanges.ts](#src-features-betareaders-trackedchanges-ts)
- **features/binder**
  - [features/binder/Binder.tsx](#src-features-binder-binder-tsx)
- **features/bookDetails**
  - [features/bookDetails/BookDetailsDialog.tsx](#src-features-bookdetails-bookdetailsdialog-tsx)
  - [features/bookDetails/CoverPicker.tsx](#src-features-bookdetails-coverpicker-tsx)
  - [features/bookDetails/bookDetails.ts](#src-features-bookdetails-bookdetails-ts)
  - [features/bookDetails/bookDetailsStore.ts](#src-features-bookdetails-bookdetailsstore-ts)
- **features/bookRead**
  - [features/bookRead/FindingsCard.tsx](#src-features-bookread-findingscard-tsx)
  - [features/bookRead/bookRead.ts](#src-features-bookread-bookread-ts)
  - [features/bookRead/bookReadStore.ts](#src-features-bookread-bookreadstore-ts)
- **features/calendar**
  - [features/calendar/BornRow.tsx](#src-features-calendar-bornrow-tsx)
  - [features/calendar/CalendarDialog.tsx](#src-features-calendar-calendardialog-tsx)
  - [features/calendar/calendar.ts](#src-features-calendar-calendar-ts)
  - [features/calendar/calendarStore.ts](#src-features-calendar-calendarstore-ts)
- **features/canvas**
  - [features/canvas/CanvasFind.tsx](#src-features-canvas-canvasfind-tsx)
  - [features/canvas/LineSwatch.tsx](#src-features-canvas-lineswatch-tsx)
  - [features/canvas/LinkEdge.tsx](#src-features-canvas-linkedge-tsx)
  - [features/canvas/LinkPairList.tsx](#src-features-canvas-linkpairlist-tsx)
  - [features/canvas/LinkTimeBar.tsx](#src-features-canvas-linktimebar-tsx)
  - [features/canvas/SnapGuides.tsx](#src-features-canvas-snapguides-tsx)
  - [features/canvas/WorkspaceCanvas.tsx](#src-features-canvas-workspacecanvas-tsx)
  - [features/canvas/beside.ts](#src-features-canvas-beside-ts)
  - [features/canvas/buildGraph.ts](#src-features-canvas-buildgraph-ts)
  - [features/canvas/cameraKeys.ts](#src-features-canvas-camerakeys-ts)
  - [features/canvas/canvasFilter.ts](#src-features-canvas-canvasfilter-ts)
  - [features/canvas/canvasSelection.ts](#src-features-canvas-canvasselection-ts)
  - [features/canvas/cardClick.ts](#src-features-canvas-cardclick-ts)
  - [features/canvas/cardEdit.ts](#src-features-canvas-cardedit-ts)
  - [features/canvas/cardFocus.ts](#src-features-canvas-cardfocus-ts)
  - [features/canvas/cardImages.ts](#src-features-canvas-cardimages-ts)
  - [features/canvas/cardLabels.ts](#src-features-canvas-cardlabels-ts)
  - [features/canvas/cards.tsx](#src-features-canvas-cards-tsx)
  - [features/canvas/linesAt.ts](#src-features-canvas-linesat-ts)
  - [features/canvas/linkFan.ts](#src-features-canvas-linkfan-ts)
  - [features/canvas/linkFanStore.ts](#src-features-canvas-linkfanstore-ts)
  - [features/canvas/linkLabel.ts](#src-features-canvas-linklabel-ts)
  - [features/canvas/linkPairStore.ts](#src-features-canvas-linkpairstore-ts)
  - [features/canvas/linkRoute.ts](#src-features-canvas-linkroute-ts)
  - [features/canvas/linkStyle.ts](#src-features-canvas-linkstyle-ts)
  - [features/canvas/litEdges.ts](#src-features-canvas-litedges-ts)
  - [features/canvas/litPairStore.ts](#src-features-canvas-litpairstore-ts)
  - [features/canvas/nodeSync.ts](#src-features-canvas-nodesync-ts)
  - [features/canvas/panelPlace.ts](#src-features-canvas-panelplace-ts)
  - [features/canvas/regionMaps.ts](#src-features-canvas-regionmaps-ts)
  - [features/canvas/regions.ts](#src-features-canvas-regions-ts)
  - [features/canvas/reveal.ts](#src-features-canvas-reveal-ts)
  - [features/canvas/savedViews.ts](#src-features-canvas-savedviews-ts)
  - [features/canvas/snapping.ts](#src-features-canvas-snapping-ts)
  - [features/canvas/spotNextTo.ts](#src-features-canvas-spotnextto-ts)
  - [features/canvas/startSpots.ts](#src-features-canvas-startspots-ts)
  - [features/canvas/storyMap.ts](#src-features-canvas-storymap-ts)
  - [features/canvas/tidy.ts](#src-features-canvas-tidy-ts)
  - [features/canvas/treeLayout.ts](#src-features-canvas-treelayout-ts)
  - [features/canvas/useCameraKeys.ts](#src-features-canvas-usecamerakeys-ts)
  - [features/canvas/useRevealCard.ts](#src-features-canvas-userevealcard-ts)
  - [features/canvas/useSnapping.ts](#src-features-canvas-usesnapping-ts)
- **features/codex**
  - [features/codex/CardTabs.tsx](#src-features-codex-cardtabs-tsx)
  - [features/codex/ChapterStrip.tsx](#src-features-codex-chapterstrip-tsx)
  - [features/codex/CodexInspector.tsx](#src-features-codex-codexinspector-tsx)
  - [features/codex/CodexPanel.tsx](#src-features-codex-codexpanel-tsx)
  - [features/codex/DossierDetails.tsx](#src-features-codex-dossierdetails-tsx)
  - [features/codex/DossierFold.tsx](#src-features-codex-dossierfold-tsx)
  - [features/codex/DossierLinks.tsx](#src-features-codex-dossierlinks-tsx)
  - [features/codex/EntryArt.tsx](#src-features-codex-entryart-tsx)
  - [features/codex/EntryDossier.tsx](#src-features-codex-entrydossier-tsx)
  - [features/codex/EntryMenu.tsx](#src-features-codex-entrymenu-tsx)
  - [features/codex/FloatingCards.tsx](#src-features-codex-floatingcards-tsx)
  - [features/codex/LinkAdd.tsx](#src-features-codex-linkadd-tsx)
  - [features/codex/LinkChange.tsx](#src-features-codex-linkchange-tsx)
  - [features/codex/LinkSteps.tsx](#src-features-codex-linksteps-tsx)
  - [features/codex/PairNote.tsx](#src-features-codex-pairnote-tsx)
  - [features/codex/PairView.tsx](#src-features-codex-pairview-tsx)
  - [features/codex/addFromSelection.tsx](#src-features-codex-addfromselection-tsx)
  - [features/codex/artActions.ts](#src-features-codex-artactions-ts)
  - [features/codex/clicked.ts](#src-features-codex-clicked-ts)
  - [features/codex/codexList.ts](#src-features-codex-codexlist-ts)
  - [features/codex/codexPanelStore.ts](#src-features-codex-codexpanelstore-ts)
  - [features/codex/dossier.ts](#src-features-codex-dossier-ts)
  - [features/codex/entryActions.ts](#src-features-codex-entryactions-ts)
  - [features/codex/entryCommands.ts](#src-features-codex-entrycommands-ts)
  - [features/codex/facts.ts](#src-features-codex-facts-ts)
  - [features/codex/linkTargets.ts](#src-features-codex-linktargets-ts)
  - [features/codex/linkTime.ts](#src-features-codex-linktime-ts)
  - [features/codex/otherCard.ts](#src-features-codex-othercard-ts)
  - [features/codex/otherNames.ts](#src-features-codex-othernames-ts)
  - [features/codex/pinnedCards.ts](#src-features-codex-pinnedcards-ts)
  - [features/codex/relationshipActions.ts](#src-features-codex-relationshipactions-ts)
  - [features/codex/selectionName.ts](#src-features-codex-selectionname-ts)
  - [features/codex/storyTimeStore.ts](#src-features-codex-storytimestore-ts)
  - [features/codex/strip.ts](#src-features-codex-strip-ts)
  - [features/codex/tabDrag.ts](#src-features-codex-tabdrag-ts)
  - [features/codex/ties.ts](#src-features-codex-ties-ts)
  - [features/codex/useChapterPick.ts](#src-features-codex-usechapterpick-ts)
  - [features/codex/useTieDrag.ts](#src-features-codex-usetiedrag-ts)
- **features/comments**
  - [features/comments/CommentMargin.tsx](#src-features-comments-commentmargin-tsx)
  - [features/comments/commentMark.ts](#src-features-comments-commentmark-ts)
  - [features/comments/comments.ts](#src-features-comments-comments-ts)
  - [features/comments/commentsStore.ts](#src-features-comments-commentsstore-ts)
  - [features/comments/startComment.ts](#src-features-comments-startcomment-ts)
- **features/crashReports**
  - [features/crashReports/CrashBoundary.tsx](#src-features-crashreports-crashboundary-tsx)
  - [features/crashReports/CrashReportsDialog.tsx](#src-features-crashreports-crashreportsdialog-tsx)
  - [features/crashReports/crashStore.ts](#src-features-crashreports-crashstore-ts)
- **features/cuttings**
  - [features/cuttings/CuttingsPanel.tsx](#src-features-cuttings-cuttingspanel-tsx)
  - [features/cuttings/cuttings.ts](#src-features-cuttings-cuttings-ts)
  - [features/cuttings/cuttingsActions.ts](#src-features-cuttings-cuttingsactions-ts)
  - [features/cuttings/cuttingsStore.ts](#src-features-cuttings-cuttingsstore-ts)
  - [features/cuttings/menuContributions.ts](#src-features-cuttings-menucontributions-ts)
  - [features/cuttings/passage.ts](#src-features-cuttings-passage-ts)
- **features/dialogue**
  - [features/dialogue/DialogueDialog.tsx](#src-features-dialogue-dialoguedialog-tsx)
  - [features/dialogue/dialogue.ts](#src-features-dialogue-dialogue-ts)
  - [features/dialogue/dialogueStore.ts](#src-features-dialogue-dialoguestore-ts)
- **features/editorEdits**
  - [features/editorEdits/EditorDialog.tsx](#src-features-editoredits-editordialog-tsx)
  - [features/editorEdits/EditsBar.tsx](#src-features-editoredits-editsbar-tsx)
  - [features/editorEdits/applyEdit.ts](#src-features-editoredits-applyedit-ts)
  - [features/editorEdits/editsExtension.ts](#src-features-editoredits-editsextension-ts)
  - [features/editorEdits/findEdit.ts](#src-features-editoredits-findedit-ts)
  - [features/editorEdits/review.ts](#src-features-editoredits-review-ts)
  - [features/editorEdits/reviewActions.ts](#src-features-editoredits-reviewactions-ts)
  - [features/editorEdits/reviewStore.ts](#src-features-editoredits-reviewstore-ts)
- **features/editor**
  - [features/editor/CastStrip.tsx](#src-features-editor-caststrip-tsx)
  - [features/editor/ChapterEditor.tsx](#src-features-editor-chaptereditor-tsx)
  - [features/editor/NamePreview.tsx](#src-features-editor-namepreview-tsx)
  - [features/editor/WriteView.tsx](#src-features-editor-writeview-tsx)
  - [features/editor/chapterHeaderMenu.ts](#src-features-editor-chapterheadermenu-ts)
  - [features/editor/codexNamesExtension.ts](#src-features-editor-codexnamesextension-ts)
  - [features/editor/editorBridge.ts](#src-features-editor-editorbridge-ts)
  - [features/editor/editorMenu.ts](#src-features-editor-editormenu-ts)
  - [features/editor/find/FindBar.tsx](#src-features-editor-find-findbar-tsx)
  - [features/editor/find/findBarStore.ts](#src-features-editor-find-findbarstore-ts)
  - [features/editor/find/findExtension.ts](#src-features-editor-find-findextension-ts)
  - [features/editor/nameAutocompleteExtension.ts](#src-features-editor-nameautocompleteextension-ts)
  - [features/editor/nameCompletion.ts](#src-features-editor-namecompletion-ts)
  - [features/editor/openEditor.ts](#src-features-editor-openeditor-ts)
  - [features/editor/paragraphs.ts](#src-features-editor-paragraphs-ts)
  - [features/editor/pictures.ts](#src-features-editor-pictures-ts)
  - [features/editor/sceneBreak.ts](#src-features-editor-scenebreak-ts)
  - [features/editor/schema.ts](#src-features-editor-schema-ts)
  - [features/editor/typing.ts](#src-features-editor-typing-ts)
  - [features/editor/typography.ts](#src-features-editor-typography-ts)
  - [features/editor/useLiveEditor.ts](#src-features-editor-useliveeditor-ts)
  - [features/editor/useNamePreview.tsx](#src-features-editor-usenamepreview-tsx)
  - [features/editor/writingModeExtension.ts](#src-features-editor-writingmodeextension-ts)
  - [features/editor/writingModeStore.ts](#src-features-editor-writingmodestore-ts)
- **features/encryption**
  - [features/encryption/EncryptionDialog.tsx](#src-features-encryption-encryptiondialog-tsx)
  - [features/encryption/encryptionStore.ts](#src-features-encryption-encryptionstore-ts)
  - [features/encryption/keyring.ts](#src-features-encryption-keyring-ts)
- **features/export**
  - [features/export/ExportDialog.tsx](#src-features-export-exportdialog-tsx)
  - [features/export/ExportOptions.tsx](#src-features-export-exportoptions-tsx)
  - [features/export/codexBible.ts](#src-features-export-codexbible-ts)
  - [features/export/design/DesignOptions.tsx](#src-features-export-design-designoptions-tsx)
  - [features/export/design/bookDesign.ts](#src-features-export-design-bookdesign-ts)
  - [features/export/design/epubDesign.ts](#src-features-export-design-epubdesign-ts)
  - [features/export/design/opening.ts](#src-features-export-design-opening-ts)
  - [features/export/design/ornaments.ts](#src-features-export-design-ornaments-ts)
  - [features/export/exportDialogStore.ts](#src-features-export-exportdialogstore-ts)
  - [features/export/formats.ts](#src-features-export-formats-ts)
  - [features/export/manuscript.ts](#src-features-export-manuscript-ts)
  - [features/export/options.ts](#src-features-export-options-ts)
  - [features/export/presets.ts](#src-features-export-presets-ts)
  - [features/export/preview/EbookPreview.tsx](#src-features-export-preview-ebookpreview-tsx)
  - [features/export/preview/PageBar.tsx](#src-features-export-preview-pagebar-tsx)
  - [features/export/preview/PageCanvas.tsx](#src-features-export-preview-pagecanvas-tsx)
  - [features/export/preview/PreviewWindow.tsx](#src-features-export-preview-previewwindow-tsx)
  - [features/export/preview/PrintPreview.tsx](#src-features-export-preview-printpreview-tsx)
  - [features/export/preview/drawPage.ts](#src-features-export-preview-drawpage-ts)
  - [features/export/preview/readEbook.ts](#src-features-export-preview-readebook-ts)
  - [features/export/preview/spreads.ts](#src-features-export-preview-spreads-ts)
  - [features/export/preview/useEbookPages.tsx](#src-features-export-preview-useebookpages-tsx)
  - [features/export/preview/usePageKeys.ts](#src-features-export-preview-usepagekeys-ts)
  - [features/export/preview/usePictures.ts](#src-features-export-preview-usepictures-ts)
  - [features/export/preview/useStageSize.ts](#src-features-export-preview-usestagesize-ts)
  - [features/export/print/bookFonts.ts](#src-features-export-print-bookfonts-ts)
  - [features/export/print/embedFace.ts](#src-features-export-print-embedface-ts)
  - [features/export/print/pdfPictures.ts](#src-features-export-print-pdfpictures-ts)
  - [features/export/print/printBook.ts](#src-features-export-print-printbook-ts)
  - [features/export/print/printOptions.ts](#src-features-export-print-printoptions-ts)
  - [features/export/print/printPdf.ts](#src-features-export-print-printpdf-ts)
  - [features/export/print/truetype.ts](#src-features-export-print-truetype-ts)
  - [features/export/writers/docx.ts](#src-features-export-writers-docx-ts)
  - [features/export/writers/epub.ts](#src-features-export-writers-epub-ts)
  - [features/export/writers/pdf.ts](#src-features-export-writers-pdf-ts)
  - [features/export/writers/pdfLayout.ts](#src-features-export-writers-pdflayout-ts)
  - [features/export/writers/text.ts](#src-features-export-writers-text-ts)
- **features/hush**
  - [features/hush/hush.ts](#src-features-hush-hush-ts)
  - [features/hush/useHush.ts](#src-features-hush-usehush-ts)
- **features/ideas**
  - [features/ideas/IdeasView.tsx](#src-features-ideas-ideasview-tsx)
  - [features/ideas/ideas.ts](#src-features-ideas-ideas-ts)
  - [features/ideas/ideasActions.ts](#src-features-ideas-ideasactions-ts)
- **features/import**
  - [features/import/ImportDialog.tsx](#src-features-import-importdialog-tsx)
  - [features/import/bringIn.ts](#src-features-import-bringin-ts)
  - [features/import/importStore.ts](#src-features-import-importstore-ts)
  - [features/import/parseManuscript.ts](#src-features-import-parsemanuscript-ts)
  - [features/import/scrivener/rtf.ts](#src-features-import-scrivener-rtf-ts)
  - [features/import/scrivener/scrivener.ts](#src-features-import-scrivener-scrivener-ts)
- **features/kinds**
  - [features/kinds/KindStyles.tsx](#src-features-kinds-kindstyles-tsx)
  - [features/kinds/KindsDialog.tsx](#src-features-kinds-kindsdialog-tsx)
  - [features/kinds/kindCss.ts](#src-features-kinds-kindcss-ts)
  - [features/kinds/kindsStore.ts](#src-features-kinds-kindsstore-ts)
- **features/languages**
  - [features/languages/LanguagesDialog.tsx](#src-features-languages-languagesdialog-tsx)
  - [features/languages/WordPreview.tsx](#src-features-languages-wordpreview-tsx)
  - [features/languages/commonMeanings.ts](#src-features-languages-commonmeanings-ts)
  - [features/languages/english.ts](#src-features-languages-english-ts)
  - [features/languages/languageNames.ts](#src-features-languages-languagenames-ts)
  - [features/languages/languages.ts](#src-features-languages-languages-ts)
  - [features/languages/languagesStore.ts](#src-features-languages-languagesstore-ts)
  - [features/languages/menuContributions.ts](#src-features-languages-menucontributions-ts)
- **features/layout**
  - [features/layout/EbookPages.tsx](#src-features-layout-ebookpages-tsx)
  - [features/layout/LayoutPanel.tsx](#src-features-layout-layoutpanel-tsx)
  - [features/layout/LayoutView.tsx](#src-features-layout-layoutview-tsx)
  - [features/layout/PageButton.tsx](#src-features-layout-pagebutton-tsx)
  - [features/layout/PrintPages.tsx](#src-features-layout-printpages-tsx)
  - [features/layout/PrintPicture.tsx](#src-features-layout-printpicture-tsx)
  - [features/layout/addPicture.ts](#src-features-layout-addpicture-ts)
  - [features/layout/layoutEdits.ts](#src-features-layout-layoutedits-ts)
  - [features/layout/layoutStore.ts](#src-features-layout-layoutstore-ts)
- **features/library**
  - [features/library/FirstRun.tsx](#src-features-library-firstrun-tsx)
  - [features/library/ThemePicker.tsx](#src-features-library-themepicker-tsx)
  - [features/library/WelcomeBubble.tsx](#src-features-library-welcomebubble-tsx)
  - [features/library/WelcomeHost.tsx](#src-features-library-welcomehost-tsx)
  - [features/library/WelcomeScreen.tsx](#src-features-library-welcomescreen-tsx)
  - [features/library/firstThemes.ts](#src-features-library-firstthemes-ts)
  - [features/library/greeting.ts](#src-features-library-greeting-ts)
  - [features/library/libraryStore.ts](#src-features-library-librarystore-ts)
  - [features/library/recentProjects.ts](#src-features-library-recentprojects-ts)
- **features/linkKinds**
  - [features/linkKinds/KindChips.tsx](#src-features-linkkinds-kindchips-tsx)
  - [features/linkKinds/LinkColorDialog.tsx](#src-features-linkkinds-linkcolordialog-tsx)
  - [features/linkKinds/LinkKindsDialog.tsx](#src-features-linkkinds-linkkindsdialog-tsx)
  - [features/linkKinds/linkKindsStore.ts](#src-features-linkkinds-linkkindsstore-ts)
- **features/lunaris**
  - [features/lunaris/CompanionSettings.tsx](#src-features-lunaris-companionsettings-tsx)
  - [features/lunaris/LunarisAvatar.tsx](#src-features-lunaris-lunarisavatar-tsx)
  - [features/lunaris/LunarisHead.tsx](#src-features-lunaris-lunarishead-tsx)
  - [features/lunaris/TitleArt.tsx](#src-features-lunaris-titleart-tsx)
  - [features/lunaris/avatarStore.ts](#src-features-lunaris-avatarstore-ts)
  - [features/lunaris/companion.ts](#src-features-lunaris-companion-ts)
  - [features/lunaris/companionStore.ts](#src-features-lunaris-companionstore-ts)
  - [features/lunaris/fieldReactions.ts](#src-features-lunaris-fieldreactions-ts)
  - [features/lunaris/live/LivePortrait.tsx](#src-features-lunaris-live-liveportrait-tsx)
  - [features/lunaris/live/LiveStage.tsx](#src-features-lunaris-live-livestage-tsx)
  - [features/lunaris/live/liveAvatar.ts](#src-features-lunaris-live-liveavatar-ts)
- **features/markdownSync**
  - [features/markdownSync/MarkdownSyncDialog.tsx](#src-features-markdownsync-markdownsyncdialog-tsx)
  - [features/markdownSync/markdown.ts](#src-features-markdownsync-markdown-ts)
  - [features/markdownSync/markdownSyncStore.ts](#src-features-markdownsync-markdownsyncstore-ts)
  - [features/markdownSync/syncFolder.ts](#src-features-markdownsync-syncfolder-ts)
  - [features/markdownSync/syncPlan.ts](#src-features-markdownsync-syncplan-ts)
- **features/memory**
  - [features/memory/MemorySettings.tsx](#src-features-memory-memorysettings-tsx)
  - [features/memory/keptChat.ts](#src-features-memory-keptchat-ts)
  - [features/memory/memory.ts](#src-features-memory-memory-ts)
  - [features/memory/memoryStore.ts](#src-features-memory-memorystore-ts)
- **features/names**
  - [features/names/NameHelperDialog.tsx](#src-features-names-namehelperdialog-tsx)
  - [features/names/nameHelper.ts](#src-features-names-namehelper-ts)
  - [features/names/nameHelperStore.ts](#src-features-names-namehelperstore-ts)
- **features/navigation**
  - [features/navigation/history.ts](#src-features-navigation-history-ts)
  - [features/navigation/historyStore.ts](#src-features-navigation-historystore-ts)
  - [features/navigation/useAdjacentChapters.ts](#src-features-navigation-useadjacentchapters-ts)
  - [features/navigation/useGlobalHotkeys.ts](#src-features-navigation-useglobalhotkeys-ts)
- **features/notes**
  - [features/notes/ChapterNotes.tsx](#src-features-notes-chapternotes-tsx)
  - [features/notes/NoteEditor.tsx](#src-features-notes-noteeditor-tsx)
  - [features/notes/menuContributions.ts](#src-features-notes-menucontributions-ts)
  - [features/notes/noteEditorStore.ts](#src-features-notes-noteeditorstore-ts)
  - [features/notes/noteNode.ts](#src-features-notes-notenode-ts)
  - [features/notes/notes.ts](#src-features-notes-notes-ts)
- **features/outline**
  - [features/outline/OutlineView.tsx](#src-features-outline-outlineview-tsx)
- **features/overview**
  - [features/overview/OverviewBar.tsx](#src-features-overview-overviewbar-tsx)
  - [features/overview/overview.ts](#src-features-overview-overview-ts)
  - [features/overview/overviewStore.ts](#src-features-overview-overviewstore-ts)
- **features/parts**
  - [features/parts/chapterDrag.ts](#src-features-parts-chapterdrag-ts)
  - [features/parts/partActions.ts](#src-features-parts-partactions-ts)
  - [features/parts/parts.ts](#src-features-parts-parts-ts)
  - [features/parts/partsStore.ts](#src-features-parts-partsstore-ts)
- **features/plotGrid**
  - [features/plotGrid/PlotGridView.tsx](#src-features-plotgrid-plotgridview-tsx)
  - [features/plotGrid/moveInGrid.ts](#src-features-plotgrid-moveingrid-ts)
- **features/pov**
  - [features/pov/PovButton.tsx](#src-features-pov-povbutton-tsx)
  - [features/pov/pov.ts](#src-features-pov-pov-ts)
  - [features/pov/povActions.tsx](#src-features-pov-povactions-tsx)
- **features/project**
  - [features/project/NewProjectDialog.tsx](#src-features-project-newprojectdialog-tsx)
  - [features/project/RestoreDialog.tsx](#src-features-project-restoredialog-tsx)
  - [features/project/backups.ts](#src-features-project-backups-ts)
  - [features/project/browseProjects.ts](#src-features-project-browseprojects-ts)
  - [features/project/history.ts](#src-features-project-history-ts)
  - [features/project/projectFiles.ts](#src-features-project-projectfiles-ts)
  - [features/project/projectStore.ts](#src-features-project-projectstore-ts)
  - [features/project/repository.ts](#src-features-project-repository-ts)
  - [features/project/restoreStore.ts](#src-features-project-restorestore-ts)
  - [features/project/sampleProject.ts](#src-features-project-sampleproject-ts)
  - [features/project/sampleProse.ts](#src-features-project-sampleprose-ts)
  - [features/project/templates.ts](#src-features-project-templates-ts)
  - [features/project/workspaceStore.ts](#src-features-project-workspacestore-ts)
- **features/proofread**
  - [features/proofread/ProofreadPanel.tsx](#src-features-proofread-proofreadpanel-tsx)
  - [features/proofread/menuContributions.ts](#src-features-proofread-menucontributions-ts)
  - [features/proofread/proofread.ts](#src-features-proofread-proofread-ts)
  - [features/proofread/proofreadExtension.ts](#src-features-proofread-proofreadextension-ts)
  - [features/proofread/proofreadStore.ts](#src-features-proofread-proofreadstore-ts)
- **features/readAloud**
  - [features/readAloud/ReadAloudBar.tsx](#src-features-readaloud-readaloudbar-tsx)
  - [features/readAloud/menuContributions.ts](#src-features-readaloud-menucontributions-ts)
  - [features/readAloud/readAloudExtension.ts](#src-features-readaloud-readaloudextension-ts)
  - [features/readAloud/readAloudStore.ts](#src-features-readaloud-readaloudstore-ts)
  - [features/readAloud/sentences.ts](#src-features-readaloud-sentences-ts)
  - [features/readAloud/voices.ts](#src-features-readaloud-voices-ts)
- **features/readThrough**
  - [features/readThrough/ReadThroughPanel.tsx](#src-features-readthrough-readthroughpanel-tsx)
  - [features/readThrough/readThrough.ts](#src-features-readthrough-readthrough-ts)
  - [features/readThrough/readThroughStore.ts](#src-features-readthrough-readthroughstore-ts)
- **features/reading**
  - [features/reading/ReadingView.tsx](#src-features-reading-readingview-tsx)
  - [features/reading/reading.ts](#src-features-reading-reading-ts)
  - [features/reading/readingActions.ts](#src-features-reading-readingactions-ts)
  - [features/reading/readingStore.ts](#src-features-reading-readingstore-ts)
- **features/rehearsal**
  - [features/rehearsal/RehearsalTurns.tsx](#src-features-rehearsal-rehearsalturns-tsx)
  - [features/rehearsal/rehearsal.ts](#src-features-rehearsal-rehearsal-ts)
  - [features/rehearsal/rehearse.ts](#src-features-rehearsal-rehearse-ts)
  - [features/rehearsal/voice.ts](#src-features-rehearsal-voice-ts)
- **features/rename**
  - [features/rename/RenameDialog.tsx](#src-features-rename-renamedialog-tsx)
  - [features/rename/applyRename.ts](#src-features-rename-applyrename-ts)
  - [features/rename/renameEverywhere.ts](#src-features-rename-renameeverywhere-ts)
  - [features/rename/renameStore.ts](#src-features-rename-renamestore-ts)
- **features/research**
  - [features/research/AttachedResearch.tsx](#src-features-research-attachedresearch-tsx)
  - [features/research/ResearchShelf.tsx](#src-features-research-researchshelf-tsx)
  - [features/research/researchActions.ts](#src-features-research-researchactions-ts)
  - [features/research/researchStore.ts](#src-features-research-researchstore-ts)
  - [features/research/targets.ts](#src-features-research-targets-ts)
- **features/revision**
  - [features/revision/RevisionDialogs.tsx](#src-features-revision-revisiondialogs-tsx)
  - [features/revision/passes.ts](#src-features-revision-passes-ts)
  - [features/revision/revisionStore.ts](#src-features-revision-revisionstore-ts)
  - [features/revision/suggestPasses.ts](#src-features-revision-suggestpasses-ts)
- **features/rhythm**
  - [features/rhythm/RhythmStrip.tsx](#src-features-rhythm-rhythmstrip-tsx)
  - [features/rhythm/rhythm.ts](#src-features-rhythm-rhythm-ts)
- **features/sampleHunt**
  - [features/sampleHunt/AnswerCard.tsx](#src-features-samplehunt-answercard-tsx)
  - [features/sampleHunt/planted.ts](#src-features-samplehunt-planted-ts)
- **features/savedPrompts**
  - [features/savedPrompts/SavedPromptsDialog.tsx](#src-features-savedprompts-savedpromptsdialog-tsx)
  - [features/savedPrompts/SlashMenu.tsx](#src-features-savedprompts-slashmenu-tsx)
  - [features/savedPrompts/runSavedPrompt.ts](#src-features-savedprompts-runsavedprompt-ts)
  - [features/savedPrompts/savedPrompts.ts](#src-features-savedprompts-savedprompts-ts)
  - [features/savedPrompts/savedPromptsStore.ts](#src-features-savedprompts-savedpromptsstore-ts)
- **features/sceneDraft**
  - [features/sceneDraft/DraftTools.tsx](#src-features-scenedraft-drafttools-tsx)
  - [features/sceneDraft/draftScene.ts](#src-features-scenedraft-draftscene-ts)
  - [features/sceneDraft/placeDraft.ts](#src-features-scenedraft-placedraft-ts)
  - [features/sceneDraft/sceneBrief.ts](#src-features-scenedraft-scenebrief-ts)
- **features/scenes**
  - [features/scenes/SceneBreakView.tsx](#src-features-scenes-scenebreakview-tsx)
  - [features/scenes/editableSceneBreak.ts](#src-features-scenes-editablescenebreak-ts)
  - [features/scenes/openScene.ts](#src-features-scenes-openscene-ts)
  - [features/scenes/scenes.ts](#src-features-scenes-scenes-ts)
- **features/search**
  - [features/search/SearchPanel.tsx](#src-features-search-searchpanel-tsx)
  - [features/search/replaceInProject.ts](#src-features-search-replaceinproject-ts)
  - [features/search/searchProject.ts](#src-features-search-searchproject-ts)
  - [features/search/searchStore.ts](#src-features-search-searchstore-ts)
- **features/series**
  - [features/series/SeriesDialog.tsx](#src-features-series-seriesdialog-tsx)
  - [features/series/seriesActions.ts](#src-features-series-seriesactions-ts)
  - [features/series/seriesStore.ts](#src-features-series-seriesstore-ts)
- **features/skinEditor**
  - [features/skinEditor/SkinCard.tsx](#src-features-skineditor-skincard-tsx)
  - [features/skinEditor/SkinEditor.tsx](#src-features-skineditor-skineditor-tsx)
  - [features/skinEditor/fields.ts](#src-features-skineditor-fields-ts)
  - [features/skinEditor/skinEditorStore.ts](#src-features-skineditor-skineditorstore-ts)
- **features/smallLunaris**
  - [features/smallLunaris/SmallLunaris.tsx](#src-features-smalllunaris-smalllunaris-tsx)
  - [features/smallLunaris/look.ts](#src-features-smalllunaris-look-ts)
  - [features/smallLunaris/place.ts](#src-features-smalllunaris-place-ts)
- **features/snapshots**
  - [features/snapshots/DiffView.tsx](#src-features-snapshots-diffview-tsx)
  - [features/snapshots/SnapshotsDialog.tsx](#src-features-snapshots-snapshotsdialog-tsx)
  - [features/snapshots/WhatChangedDialog.tsx](#src-features-snapshots-whatchangeddialog-tsx)
  - [features/snapshots/compare.ts](#src-features-snapshots-compare-ts)
  - [features/snapshots/sessions.ts](#src-features-snapshots-sessions-ts)
  - [features/snapshots/snapshotStore.ts](#src-features-snapshots-snapshotstore-ts)
  - [features/snapshots/whatChangedStore.ts](#src-features-snapshots-whatchangedstore-ts)
- **features/spellcheck**
  - [features/spellcheck/DictionariesPanel.tsx](#src-features-spellcheck-dictionariespanel-tsx)
  - [features/spellcheck/dictionariesStore.ts](#src-features-spellcheck-dictionariesstore-ts)
  - [features/spellcheck/dictionaryFiles.ts](#src-features-spellcheck-dictionaryfiles-ts)
  - [features/spellcheck/engine/hunspellCore.ts](#src-features-spellcheck-engine-hunspellcore-ts)
  - [features/spellcheck/engine/ownDictionaries.ts](#src-features-spellcheck-engine-owndictionaries-ts)
  - [features/spellcheck/engine/spell.worker.ts](#src-features-spellcheck-engine-spell-worker-ts)
  - [features/spellcheck/engine/types.ts](#src-features-spellcheck-engine-types-ts)
  - [features/spellcheck/engine/workerChecker.ts](#src-features-spellcheck-engine-workerchecker-ts)
  - [features/spellcheck/languages.ts](#src-features-spellcheck-languages-ts)
  - [features/spellcheck/menuContributions.ts](#src-features-spellcheck-menucontributions-ts)
  - [features/spellcheck/spellStore.ts](#src-features-spellcheck-spellstore-ts)
  - [features/spellcheck/spellcheckExtension.ts](#src-features-spellcheck-spellcheckextension-ts)
  - [features/spellcheck/tokenize.ts](#src-features-spellcheck-tokenize-ts)
- **features/split**
  - [features/split/ChapterPlan.tsx](#src-features-split-chapterplan-tsx)
  - [features/split/ChapterReader.tsx](#src-features-split-chapterreader-tsx)
  - [features/split/SplitPane.tsx](#src-features-split-splitpane-tsx)
  - [features/split/split.ts](#src-features-split-split-ts)
  - [features/split/splitStore.ts](#src-features-split-splitstore-ts)
- **features/stats**
  - [features/stats/PacingSection.tsx](#src-features-stats-pacingsection-tsx)
  - [features/stats/StatsDialog.tsx](#src-features-stats-statsdialog-tsx)
  - [features/stats/pacing.ts](#src-features-stats-pacing-ts)
  - [features/stats/skyFromWriting.ts](#src-features-stats-skyfromwriting-ts)
  - [features/stats/stats.ts](#src-features-stats-stats-ts)
  - [features/stats/statsStore.ts](#src-features-stats-statsstore-ts)
- **features/structure**
  - [features/structure/StructurePanel.tsx](#src-features-structure-structurepanel-tsx)
  - [features/structure/StructuresDialog.tsx](#src-features-structure-structuresdialog-tsx)
  - [features/structure/builtins.ts](#src-features-structure-builtins-ts)
  - [features/structure/ownStructures.ts](#src-features-structure-ownstructures-ts)
  - [features/structure/structureStore.ts](#src-features-structure-structurestore-ts)
  - [features/structure/structures.ts](#src-features-structure-structures-ts)
  - [features/structure/suggestBeats.ts](#src-features-structure-suggestbeats-ts)
- **features/style**
  - [features/style/HouseStyleDialog.tsx](#src-features-style-housestyledialog-tsx)
  - [features/style/houseStyle.ts](#src-features-style-housestyle-ts)
  - [features/style/houseStyleStore.ts](#src-features-style-housestylestore-ts)
- **features/synopsis**
  - [features/synopsis/SynopsisDialog.tsx](#src-features-synopsis-synopsisdialog-tsx)
  - [features/synopsis/askSynopsis.ts](#src-features-synopsis-asksynopsis-ts)
  - [features/synopsis/synopsis.ts](#src-features-synopsis-synopsis-ts)
  - [features/synopsis/synopsisDocx.ts](#src-features-synopsis-synopsisdocx-ts)
  - [features/synopsis/synopsisStore.ts](#src-features-synopsis-synopsisstore-ts)
- **features/tabs**
  - [features/tabs/ChapterTabs.tsx](#src-features-tabs-chaptertabs-tsx)
  - [features/tabs/tabs.ts](#src-features-tabs-tabs-ts)
  - [features/tabs/tabsStore.ts](#src-features-tabs-tabsstore-ts)
- **features/thesaurus**
  - [features/thesaurus/ThesaurusDialog.tsx](#src-features-thesaurus-thesaurusdialog-tsx)
  - [features/thesaurus/askWord.ts](#src-features-thesaurus-askword-ts)
  - [features/thesaurus/data.ts](#src-features-thesaurus-data-ts)
  - [features/thesaurus/menuContributions.ts](#src-features-thesaurus-menucontributions-ts)
  - [features/thesaurus/spot.ts](#src-features-thesaurus-spot-ts)
  - [features/thesaurus/thesaurus.ts](#src-features-thesaurus-thesaurus-ts)
  - [features/thesaurus/thesaurusActions.ts](#src-features-thesaurus-thesaurusactions-ts)
  - [features/thesaurus/thesaurusStore.ts](#src-features-thesaurus-thesaurusstore-ts)
  - [features/thesaurus/wordForms.ts](#src-features-thesaurus-wordforms-ts)
- **features/threads**
  - [features/threads/ThreadChips.tsx](#src-features-threads-threadchips-tsx)
  - [features/threads/threadActions.tsx](#src-features-threads-threadactions-tsx)
  - [features/threads/threads.ts](#src-features-threads-threads-ts)
- **features/timeline**
  - [features/timeline/TimelineView.tsx](#src-features-timeline-timelineview-tsx)
  - [features/timeline/timeline.ts](#src-features-timeline-timeline-ts)
- **features/updates**
  - [features/updates/UpdateNotice.tsx](#src-features-updates-updatenotice-tsx)
  - [features/updates/UpdateSettings.tsx](#src-features-updates-updatesettings-tsx)
  - [features/updates/updateStore.ts](#src-features-updates-updatestore-ts)
  - [features/updates/updateTalk.ts](#src-features-updates-updatetalk-ts)
- **features/versions**
  - [features/versions/VersionsDialog.tsx](#src-features-versions-versionsdialog-tsx)
  - [features/versions/versions.ts](#src-features-versions-versions-ts)
  - [features/versions/versionsStore.ts](#src-features-versions-versionsstore-ts)
- **features/wordwatch**
  - [features/wordwatch/WordWatchDialog.tsx](#src-features-wordwatch-wordwatchdialog-tsx)
  - [features/wordwatch/suggestWatch.ts](#src-features-wordwatch-suggestwatch-ts)
  - [features/wordwatch/watchList.ts](#src-features-wordwatch-watchlist-ts)
  - [features/wordwatch/wordWatch.ts](#src-features-wordwatch-wordwatch-ts)
  - [features/wordwatch/wordWatchExtension.ts](#src-features-wordwatch-wordwatchextension-ts)
  - [features/wordwatch/wordWatchStore.ts](#src-features-wordwatch-wordwatchstore-ts)
- **features/wrapUp**
  - [features/wrapUp/WrapUpPanel.tsx](#src-features-wrapup-wrapuppanel-tsx)
  - [features/wrapUp/wrapUp.ts](#src-features-wrapup-wrapup-ts)
  - [features/wrapUp/wrapUpStore.ts](#src-features-wrapup-wrapupstore-ts)
- **lib/color**
  - [lib/color/color.ts](#src-lib-color-color-ts)
- **lib/crypto**
  - [lib/crypto/sealing.ts](#src-lib-crypto-sealing-ts)
- **lib/diagnostics**
  - [lib/diagnostics/crashReports.ts](#src-lib-diagnostics-crashreports-ts)
- **lib/images**
  - [lib/images/images.ts](#src-lib-images-images-ts)
- **lib/platform**
  - [lib/platform/clipboard.ts](#src-lib-platform-clipboard-ts)
  - [lib/platform/env.ts](#src-lib-platform-env-ts)
  - [lib/platform/fileSystem.ts](#src-lib-platform-filesystem-ts)
  - [lib/platform/http.ts](#src-lib-platform-http-ts)
  - [lib/platform/openUrl.ts](#src-lib-platform-openurl-ts)
  - [lib/platform/pickFile.ts](#src-lib-platform-pickfile-ts)
  - [lib/platform/saveFile.ts](#src-lib-platform-savefile-ts)
  - [lib/platform/secrets.ts](#src-lib-platform-secrets-ts)
  - [lib/platform/systemDialogs.ts](#src-lib-platform-systemdialogs-ts)
  - [lib/platform/systemInfo.ts](#src-lib-platform-systeminfo-ts)
  - [lib/platform/updater.ts](#src-lib-platform-updater-ts)
  - [lib/platform/window.ts](#src-lib-platform-window-ts)
- **lib/text**
  - [lib/text/fuzzy.ts](#src-lib-text-fuzzy-ts)
  - [lib/text/mentions.ts](#src-lib-text-mentions-ts)
  - [lib/text/names.ts](#src-lib-text-names-ts)
  - [lib/text/pickNames.ts](#src-lib-text-picknames-ts)
  - [lib/text/words.ts](#src-lib-text-words-ts)
- **testing**
  - [testing/smallStory.ts](#src-testing-smallstory-ts)
- **ui**
  - [ui/UiLayers.tsx](#src-ui-uilayers-tsx)
- **ui/background**
  - [ui/background/BackgroundLayer.tsx](#src-ui-background-backgroundlayer-tsx)
  - [ui/background/field.ts](#src-ui-background-field-ts)
  - [ui/background/fieldEvents.ts](#src-ui-background-fieldevents-ts)
  - [ui/background/fieldInputs.ts](#src-ui-background-fieldinputs-ts)
  - [ui/background/fields/fields.ts](#src-ui-background-fields-fields-ts)
  - [ui/background/hexfield/params.ts](#src-ui-background-hexfield-params-ts)
  - [ui/background/hexfield/renderer.ts](#src-ui-background-hexfield-renderer-ts)
  - [ui/background/moonfield/renderer.ts](#src-ui-background-moonfield-renderer-ts)
  - [ui/background/shaderField.ts](#src-ui-background-shaderfield-ts)
- **ui/color**
  - [ui/color/ColorField.tsx](#src-ui-color-colorfield-tsx)
- **ui/comfort**
  - [ui/comfort/ComfortPanel.tsx](#src-ui-comfort-comfortpanel-tsx)
  - [ui/comfort/InterfaceSize.tsx](#src-ui-comfort-interfacesize-tsx)
  - [ui/comfort/comfort.ts](#src-ui-comfort-comfort-ts)
- **ui/crop**
  - [ui/crop/CropDialog.tsx](#src-ui-crop-cropdialog-tsx)
  - [ui/crop/cropStore.ts](#src-ui-crop-cropstore-ts)
  - [ui/crop/shapes.ts](#src-ui-crop-shapes-ts)
- **ui/datepicker**
  - [ui/datepicker/DatePicker.tsx](#src-ui-datepicker-datepicker-tsx)
  - [ui/datepicker/calendar.ts](#src-ui-datepicker-calendar-ts)
- **ui/dialog**
  - [ui/dialog/AskLayer.tsx](#src-ui-dialog-asklayer-tsx)
  - [ui/dialog/Dialog.tsx](#src-ui-dialog-dialog-tsx)
  - [ui/dialog/ask.ts](#src-ui-dialog-ask-ts)
- **ui/empty**
  - [ui/empty/EmptyState.tsx](#src-ui-empty-emptystate-tsx)
- **ui/files**
  - [ui/files/FileBrowser.tsx](#src-ui-files-filebrowser-tsx)
  - [ui/files/fileBrowserStore.ts](#src-ui-files-filebrowserstore-ts)
  - [ui/files/saveFile.ts](#src-ui-files-savefile-ts)
- **ui/fonts**
  - [ui/fonts/FontsPanel.tsx](#src-ui-fonts-fontspanel-tsx)
  - [ui/fonts/fonts.ts](#src-ui-fonts-fonts-ts)
- **ui/icons**
  - [ui/icons/Icon.tsx](#src-ui-icons-icon-tsx)
- **ui/keys**
  - [ui/keys/areas.ts](#src-ui-keys-areas-ts)
  - [ui/keys/keymap.ts](#src-ui-keys-keymap-ts)
  - [ui/keys/useKeys.ts](#src-ui-keys-usekeys-ts)
- **ui/menu**
  - [ui/menu/MenuLayer.tsx](#src-ui-menu-menulayer-tsx)
  - [ui/menu/menuStore.ts](#src-ui-menu-menustore-ts)
- **ui/pick**
  - [ui/pick/SearchPick.tsx](#src-ui-pick-searchpick-tsx)
  - [ui/pick/placeList.ts](#src-ui-pick-placelist-ts)
- **ui/prefs**
  - [ui/prefs/prefsStore.ts](#src-ui-prefs-prefsstore-ts)
- **ui/select**
  - [ui/select/Select.tsx](#src-ui-select-select-tsx)
- **ui/settings**
  - [ui/settings/settingsStore.ts](#src-ui-settings-settingsstore-ts)
- **ui/sky**
  - [ui/sky/MoonPhase.tsx](#src-ui-sky-moonphase-tsx)
  - [ui/sky/SkyLocationPanel.tsx](#src-ui-sky-skylocationpanel-tsx)
  - [ui/sky/astronomy.ts](#src-ui-sky-astronomy-ts)
  - [ui/sky/canvasView.ts](#src-ui-sky-canvasview-ts)
  - [ui/sky/location.ts](#src-ui-sky-location-ts)
  - [ui/sky/moonPath.ts](#src-ui-sky-moonpath-ts)
  - [ui/sky/moonlight.ts](#src-ui-sky-moonlight-ts)
  - [ui/sky/placement.ts](#src-ui-sky-placement-ts)
  - [ui/sky/places.ts](#src-ui-sky-places-ts)
  - [ui/sky/sky.ts](#src-ui-sky-sky-ts)
- **ui/switch**
  - [ui/switch/Switch.tsx](#src-ui-switch-switch-tsx)
- **ui**
  - [ui/textEditMenu.ts](#src-ui-texteditmenu-ts)
- **ui/theme**
  - [ui/theme/customSkins.ts](#src-ui-theme-customskins-ts)
  - [ui/theme/readability.ts](#src-ui-theme-readability-ts)
  - [ui/theme/themeStore.ts](#src-ui-theme-themestore-ts)
  - [ui/theme/themes.ts](#src-ui-theme-themes-ts)
- **ui/tooltip**
  - [ui/tooltip/TooltipLayer.tsx](#src-ui-tooltip-tooltiplayer-tsx)

---

## src/app/App.tsx

[Source](../src/app/App.tsx)

### `App` <sub>component</sub>

```ts
function App()
```

One frameless window: the rail | the left panel (chapters, the codex or Find, collapsible)
| the workspace | Lunaris (or, while she's hidden, her ears peeking in at the
right edge). The workspace switches between the canvas, the outline, the
timeline, the plot grid, the writing view and the finished book's pages.

---

## src/app/Rail.tsx

[Source](../src/app/Rail.tsx)

### `Rail` <sub>component</sub>

```ts
function Rail()
```

The side rail, in named groups: the views, by when in the writing they're
for (Plan, Write, Finish); then what the left panel shows, where clicking
the one already showing collapses the panel for more room; Settings at the
bottom. Names show beside the icons unless they're turned off
(`Prefs.railLabels`; a right-click here, or Settings → Appearance) or the
window is narrow.

---

## src/app/TitleBar.tsx

[Source](../src/app/TitleBar.tsx)

### `TitleBar` <sub>component</sub>

```ts
function TitleBar()
```

Frameless window title bar: the menus on the left, Inkwell's emblem (the
live moon at tonight's real phase) centered, and our own window buttons.
Everything that isn't a button drags the window (double-click maximizes).

---

## src/app/appCommands.ts

[Source](../src/app/appCommands.ts)

### `appCommands` <sub>const</sub>

```ts
const appCommands
```

App-level commands, shared by the title-bar menu and global hotkeys so the
two never drift apart.

---

## src/app/menuBar.ts

[Source](../src/app/menuBar.ts)

### `BarMenu` <sub>interface</sub>

```ts
interface BarMenu {
  label: string
  /** The letter that opens it with Alt (shown underlined while Alt is held). */
  mnemonic: string
  entries: () => MenuEntry[]
}
```

A menu on the title bar: its name, its Alt+letter, and entries built when it opens.

### `BAR_MENUS` <sub>const</sub>

```ts
const BAR_MENUS: BarMenu[]
```

The title bar's menus, in order.

---

## src/app/palette/CommandPalette.tsx

[Source](../src/app/palette/CommandPalette.tsx)

### `CommandPalette` <sub>component</sub>

```ts
function CommandPalette()
```

The command palette (Ctrl+Shift+P): every menu command by name, and places to go.

---

## src/app/palette/paletteCommands.ts

[Source](../src/app/palette/paletteCommands.ts)

What the command palette (Ctrl+Shift+P) lists. Commands come from the
title bar's menus, built fresh each time the palette opens, so the palette
and the menus never drift apart: a new menu entry is a new palette command.
Places (chapters and codex entries) join in once something is typed; until
then only the ones the writer was at lately.

### `PaletteCommand` <sub>interface</sub>

```ts
interface PaletteCommand {
  /** Stable while the app runs: "View/Outline", "chapter:<id>", "entry:<id>". */
  id: string
  label: string
  /** Where it comes from: a menu's name, "Chapter", or a codex kind. */
  group: string
  /** Its shortcut, shown on the right. */
  keys?: string
  /** For toggles: whether it's on now. */
  checked?: boolean
  run: () => void
}
```

One row in the palette.

### `menuCommands` <sub>function</sub>

```ts
function menuCommands(menus: readonly MenuSource[]): PaletteCommand[]
```

Every enabled menu entry (those in submenus too) as a palette command, grouped by its menu.

### `promptCommands` <sub>function</sub>

```ts
function promptCommands(prompts: readonly SavedPrompt[], ask: (prompt: SavedPrompt) => void): PaletteCommand[]
```

The writer's saved prompts, asked by name.

### `placeCommands` <sub>function</sub>

```ts
function placeCommands(project: Project, open: { chapter: (id: string) => void; entry: (id: string) => void }): PaletteCommand[]
```

Chapters and codex entries to go to, with what opening each does.

### `MAX_ROWS` <sub>const</sub>

```ts
const MAX_ROWS = 60
```

Most rows shown at once; typing narrows the rest.

### `visitedIds` <sub>function</sub>

```ts
function visitedIds(history: History): string[]
```

The chapters and entries the writer was at lately, newest first, without where they are now: ids for `filterPalette`.

### `filterPalette` <sub>function</sub>

```ts
function filterPalette(query: string, commands: PaletteCommand[], places: PaletteCommand[], recent: readonly string[] = []): PaletteCommand[]
```

The rows for a query. Empty: what was used or visited lately (`recent`, in
its order), then the other commands.
Typed: commands and places together, best match first.

---

## src/app/palette/paletteStore.ts

[Source](../src/app/palette/paletteStore.ts)

### `usePaletteStore` <sub>const</sub>

```ts
const usePaletteStore
```

The command palette's open state and recent commands.

---

## src/app/saveErrorNotice.ts

[Source](../src/app/saveErrorNotice.ts)

Say so when saving fails. The save state is otherwise just a dot by the
book's name (and the left panel can be collapsed), so a failure could go
unnoticed while the writer keeps working. Shown once when saving starts
failing, not again for each autosave that fails after it. Imported once by
the app shell.

---

## src/app/saveOnClose.ts

[Source](../src/app/saveOnClose.ts)

Nothing typed is lost to closing: the window waits for changes the
autosave hasn't written yet (and any save already writing), and asks
before closing if saving fails or takes over CLOSE_WAIT_MS. After a crash,
with no way to ask, it closes rather than leave the window stuck.
Changes are also saved when the writer leaves the window (switching to
another app) and, in the browser preview, when the page goes away.
Imported once by the app shell.

### `CLOSE_WAIT_MS` <sub>const</sub>

```ts
const CLOSE_WAIT_MS = 8000
```

How long closing waits for saving before asking (a drive that stopped answering).

### `readyToClose` <sub>function</sub>

```ts
async function readyToClose(): Promise<boolean>
```

Save what's waiting; true when it's safe to close (or the writer says close anyway).

---

## src/app/settings/FoldersPanel.tsx

[Source](../src/app/settings/FoldersPanel.tsx)

### `FoldersPanel` <sub>component</sub>

```ts
function FoldersPanel()
```

Settings → Writing → Folders Inkwell can open: every folder and file
chosen in the file browser or a system dialog (kept across restarts), each
to forget. The open project's folder can't be forgotten while it's open.

---

## src/app/settings/SettingsDialog.tsx

[Source](../src/app/settings/SettingsDialog.tsx)

### `SettingsDialog` <sub>component</sub>

```ts
function SettingsDialog()
```

Settings: appearance (skins with live previews, fonts, background effects),
the companion (pick or write one), the model they talk through, the sky's
location, writing options, keyboard shortcuts and updates. Everything
applies at once and is saved in preferences; Done just closes.

---

## src/app/settings/ShortcutsSection.tsx

[Source](../src/app/settings/ShortcutsSection.tsx)

### `ShortcutsSection` <sub>component</sub>

```ts
function ShortcutsSection()
```

The shortcut guide: every command with its keys, grouped. Click a shortcut
and press the new keys to change it (Escape cancels); a combo another
command uses moves only after confirming. The editor's own keys are listed
at the end, fixed.

---

## src/app/settings/grants.ts

[Source](../src/app/settings/grants.ts)

### `grantInUse` <sub>function</sub>

```ts
function grantInUse(grant: Grant, location: string | null): boolean
```

Whether forgetting `grant` would cut off the open project at `location` (it's the project, or holds it).

---

## src/dev/bigProject.ts

[Source](../src/dev/bigProject.ts)

A big made-up project for speed checks: 40 chapters, about 100,000 words,
150 codex entries mentioned throughout, links and notes. Deterministic, so
timings compare run to run. Used by scale.test.ts; never shipped.

### `bigProject` <sub>function</sub>

```ts
function bigProject(chapters = 40, wordsPerChapter = 2500, entries = 150): Project
```

The big project.

---

## src/domain/chapterStatus.ts

[Source](../src/domain/chapterStatus.ts)

### `CHAPTER_STATUSES` <sub>const</sub>

```ts
const CHAPTER_STATUSES: { value: ChapterStatus; label: string }[]
```

Chapter statuses in workflow order, with display labels (for selects and menus).

### `CHAPTER_MOODS` <sub>const</sub>

```ts
const CHAPTER_MOODS: { value: ChapterMood; label: string }[]
```

Chapter moods with display labels. Lunaris gets the chosen one as "Intended mood".

### `NO_MOOD` <sub>const</sub>

```ts
const NO_MOOD = 'none'
```

Select value meaning "no mood" (a Select can't hold undefined).

### `MOOD_OPTIONS` <sub>const</sub>

```ts
const MOOD_OPTIONS: { value: ChapterMood | typeof NO_MOOD; label: string }[] = [{ value: NO_MOOD, label: 'No mood' }, ...CHAPTER_MOODS]
```

Options for a mood Select: "No mood" first, then every mood.

### `moodFromOption` <sub>function</sub>

```ts
const moodFromOption = (value: ChapterMood | typeof NO_MOOD): ChapterMood | undefined => …
```

Turn a mood Select value back into a chapter field.

### `moodLabel` <sub>function</sub>

```ts
const moodLabel = (mood: ChapterMood) => …
```

The display label of a mood.

### `parseWordTarget` <sub>function</sub>

```ts
function parseWordTarget(text: string): number | undefined
```

Parse a word target typed by the writer ("3,000", "2.5k", "1 500").
- **Returns:** a positive whole number, or undefined for empty or invalid input (no target).

### `chapterName` <sub>function</sub>

```ts
function chapterName(chapter: { title: string; status: ChapterStatus; wordCount: number }, index: number): string
```

How a screen reader names a chapter wherever it's listed (the binder, its
canvas card): number, title, status and length, e.g. "Chapter 2: The
Lantern Road, draft, 1,240 words". `index` is its place in the manuscript.

---

## src/domain/images.ts

[Source](../src/domain/images.ts)

Which of a project's images are in use: entry faces and art, chapter strips, region
maps, research pictures and the book's cover. Images nothing uses are dropped when pictures
change, so the project (and its images/ folder) never keeps a picture
nobody sees. Pictures in the text are the exception: once added they stay
(see pictures.ts).

### `imagesInUse` <sub>function</sub>

```ts
function imagesInUse(project: Pick<Project, 'codex' | 'chapters' | 'regions' | 'research' | 'bookDetails'>): Set<Id>
```

The ids of every image something in the project shows.

### `usedImagesOnly` <sub>function</sub>

```ts
function usedImagesOnly(project: Project): Project['images']
```

The project's images, without those nothing shows (pictures from the text stay).

---

## src/domain/kinds.ts

[Source](../src/domain/kinds.ts)

Kinds of codex entry, in one place: the five every book has and the ones
the writer adds (`Project.kinds`). Everything that names, tints, shapes or
lists kinds reads from here, so a new kind shows up in every menu, filter
and face at once.

### `KindInfo` <sub>interface</sub>

```ts
interface KindInfo {
  id: CodexKind
  /** Its name, singular, capitalized ("Character", "Spell"). */
  label: string
  /** Its tint (a region color: each borrows a token). */
  color: RegionColor
  shape: FaceShape
  /** Details worth suggesting for its entries. */
  fields: readonly string[]
  builtin: boolean
}
```

What the app knows about a kind.

### `BUILTIN_KINDS` <sub>const</sub>

```ts
const BUILTIN_KINDS: readonly (KindInfo & { id: BuiltinKind })[]
```

The built-in kinds, in menu order.

### `FACE_SHAPES` <sub>const</sub>

```ts
const FACE_SHAPES: readonly { id: FaceShape; label: string }[]
```

The face shapes a kind can take, in menu order, with their names.

### `isBuiltinKind` <sub>function</sub>

```ts
function isBuiltinKind(kind: string): kind is BuiltinKind
```

Whether a kind is one of the five every book has.

### `isCustomKindId` <sub>function</sub>

```ts
function isCustomKindId(kind: string): kind is CustomKindId
```

Whether a string has a custom kind's form (`kind_` and an id safe in CSS class names).

### `kindsOf` <sub>function</sub>

```ts
function kindsOf(project: Pick<Project, 'kinds'>): KindInfo[]
```

Every kind in the book: the built-in ones, then its own (well-formed ones only).

### `kindInfo` <sub>function</sub>

```ts
function kindInfo(project: Pick<Project, 'kinds'>, kind: CodexKind): KindInfo
```

What's known about a kind. A kind the book no longer has (removed, or from
a newer file) reads as a plain, unnamed one rather than breaking anything.

### `kindNoun` <sub>function</sub>

```ts
function kindNoun(info: Pick<KindInfo, 'label'>): string
```

A kind's name in a sentence ("Name this spell", "Delete character…").

### `entryLabel` <sub>function</sub>

```ts
function entryLabel(project: Pick<Project, 'kinds'>, entry: { name: string; kind: CodexKind }): string
```

What to call an entry in lists and messages: its name, or "Unnamed character" until it has one.

### `kindWithArticle` <sub>function</sub>

```ts
function kindWithArticle(info: Pick<KindInfo, 'id' | 'label'>): string
```

A kind's name after "as" or "add" ("a character", "an item", "lore").

### `kindPlural` <sub>function</sub>

```ts
function kindPlural(info: Pick<KindInfo, 'id' | 'label'>): string
```

A kind's name for many ("Characters", "Lore", "Ships", "Sorceries").

### `kindLabelProblem` <sub>function</sub>

```ts
function kindLabelProblem(project: Pick<Project, 'kinds'>, label: string, own?: CodexKind): string | null
```

Why a kind's name can't be used, or null. Names must be new among the
book's kinds (ignoring case), so menus never show two the same.

### `newKind` <sub>function</sub>

```ts
function newKind(label: string): CustomKind
```

A new kind with the given name: plain, a rounded face, no suggested details yet.

### `addKind` <sub>function</sub>

```ts
function addKind(project: Project, kind: CustomKind): Project
```

The project with a kind added at the end.

### `updateKind` <sub>function</sub>

```ts
function updateKind(project: Project, id: CustomKindId, patch: Partial<Omit<CustomKind, 'id'>>): Project
```

The project with a kind changed.

### `entriesOfKind` <sub>function</sub>

```ts
function entriesOfKind(project: Project, kind: CodexKind): number
```

How many entries are of a kind.

### `removeKind` <sub>function</sub>

```ts
function removeKind(project: Project, id: CustomKindId, into: CodexKind = 'lore'): Project
```

The project without a kind; its entries become `into` (lore, unless said otherwise).

### `parseFields` <sub>function</sub>

```ts
function parseFields(text: string): string[]
```

Suggested details typed as a list ("Cost, Range; School") into names, without repeats.

---

## src/domain/linkKinds.ts

[Source](../src/domain/linkKinds.ts)

Kinds of link, in one place: a plain link, the four every book has (family,
romance, ally, rival) and the ones the writer adds (`Project.linkKinds`).
Each has a tint and a line style, so kinds differ by more than color.
Everything that names, draws, filters or lists link kinds reads from here.

### `PLAIN_LINK` <sub>const</sub>

```ts
const PLAIN_LINK = 'link'
```

The id the plain link goes by in lists and the filter (a link with no kind).

### `LinkKindInfo` <sub>interface</sub>

```ts
interface LinkKindInfo {
  /** The kind, or `PLAIN_LINK` for a link with none. */
  id: LinkKind | typeof PLAIN_LINK
  /** Its name, capitalized ("Family", "Debt"). */
  label: string
  /** Its color, or null for the accent a plain link is drawn in. */
  color: LinkColor | null
  line: LineStyle
  builtin: boolean
}
```

What the app knows about a kind of link.

### `PLAIN_LINK_INFO` <sub>const</sub>

```ts
const PLAIN_LINK_INFO: LinkKindInfo = { id: PLAIN_LINK, label: 'Link', color: null, line: 'solid', builtin: true }
```

The plain link: no kind, drawn as links always were.

### `BUILTIN_LINK_KINDS` <sub>const</sub>

```ts
const BUILTIN_LINK_KINDS: readonly (LinkKindInfo & { id: BuiltinLinkKind })[]
```

The built-in kinds, in menu order.

### `LINE_STYLES` <sub>const</sub>

```ts
const LINE_STYLES: readonly { id: LineStyle; label: string }[]
```

The line styles, in menu order, with their names.

### `isCustomLinkKindId` <sub>function</sub>

```ts
function isCustomLinkKindId(kind: string): kind is CustomLinkKindId
```

Whether a string has a custom link kind's form (`link_` and an id safe in CSS class names).

### `LinkKindSource` <sub>type</sub>

```ts
type LinkKindSource = Pick<Project, 'linkKinds' | 'linkKindColors'>
```

What names, colors and draws the kinds of link: the book's own kinds, and its colors for the built-in ones.

### `isPickedColor` <sub>function</sub>

```ts
function isPickedColor(color: string): color is `#${string}`
```

Whether a color is one the writer picked (`#rrggbb`), rather than a tint.

### `linkKindsOf` <sub>function</sub>

```ts
function linkKindsOf(project: LinkKindSource): LinkKindInfo[]
```

Every kind of link in the book: the plain link, the built-in kinds (in the writer's colors, if they gave any), then its own (well-formed ones only).

### `linkKindInfo` <sub>function</sub>

```ts
function linkKindInfo(project: LinkKindSource, kind: LinkKind | undefined): LinkKindInfo
```

What's known about a link's kind. No kind, or one the book no longer has
(removed, or from a newer file), reads as a plain link.

### `linkInfo` <sub>function</sub>

```ts
function linkInfo(project: LinkKindSource, rel: Pick<Relationship, 'kind' | 'color'>): LinkKindInfo
```

How one link is drawn: its kind, in its own color if it has one.

### `linkKindKey` <sub>function</sub>

```ts
function linkKindKey(project: LinkKindSource, rel: Pick<Relationship, 'kind'>): string
```

The filter's id for a link: its kind, or `PLAIN_LINK` (also for a kind the book no longer has).

### `linkKindLabelProblem` <sub>function</sub>

```ts
function linkKindLabelProblem(project: LinkKindSource, label: string, own?: LinkKind): string | null
```

Why a link kind's name can't be used, or null. Names must be new among the
book's link kinds (ignoring case), the plain "Link" included.

### `newLinkKind` <sub>function</sub>

```ts
function newLinkKind(label: string): CustomLinkKind
```

A new kind of link with the given name: plain tint, dashed.

### `addLinkKind` <sub>function</sub>

```ts
function addLinkKind(project: Project, kind: CustomLinkKind): Project
```

The project with a kind of link added at the end.

### `updateLinkKind` <sub>function</sub>

```ts
function updateLinkKind(project: Project, id: CustomLinkKindId, patch: Partial<Omit<CustomLinkKind, 'id'>>): Project
```

The project with a kind of link changed.

### `setLinkKindColor` <sub>function</sub>

```ts
function setLinkKindColor(project: Project, id: LinkKindInfo['id'], color: LinkColor | null): Project
```

The project with a kind of link's color changed, built-in or its own.
`null` gives it back its usual one (plain, for the book's own kinds).

### `pickedLinkColors` <sub>function</sub>

```ts
function pickedLinkColors(project: LinkKindSource & Pick<Project, 'relationships'>): `#${string}`[]
```

The colors the writer has picked for links and kinds of link in this book, each once, to offer again.

### `linksOfKind` <sub>function</sub>

```ts
function linksOfKind(project: Pick<Project, 'relationships'>, kind: LinkKind): number
```

How many links are of a kind, for any stretch of the story.

### `removeLinkKind` <sub>function</sub>

```ts
function removeLinkKind(project: Project, id: CustomLinkKindId): Project
```

The project without a kind of link; its links become plain.

---

## src/domain/linkSteps.ts

[Source](../src/domain/linkSteps.ts)

Links that change over the story: rivals until chapter 12, then allies. A
link's own words, kind and color are how it starts; each step says how it
stands from a chapter on, until a later one. As with an entry's changing
details (features/codex/facts.ts), a step on a chapter no longer in the
story is ignored rather than lost, and in a series the story runs on
through the books.

### `StoryLine` <sub>type</sub>

```ts
type StoryLine = Pick<Project, 'chapterOrder'> & Partial<Pick<Project, 'id' | 'series'>>
```

What steps need of a project: its chapter order, and its series' if it's in one.

### `LinkPart` <sub>interface</sub>

```ts
interface LinkPart {
  link: Id
  step?: Id
}
```

One link, or one step of it: what an edit changes.

### `LinkStage` <sub>interface</sub>

```ts
interface LinkStage {
  /** The step it comes from; none for how it starts. */
  step?: LinkStep
  /** The link with this stage's words, kind and color. */
  rel: Relationship
}
```

How a link stands for a stretch of the story.

### `stepsOf` <sub>function</sub>

```ts
function stepsOf(rel: Relationship, story: StoryLine): LinkStep[]
```

A link's steps that count, in story order.

### `stepAt` <sub>function</sub>

```ts
function stepAt(rel: Relationship, story: StoryLine, chapterId: Id | null): LinkStep | undefined
```

The step a link stands at in a chapter (null: the start of the book), or undefined while it's as it started.

### `linkAt` <sub>function</sub>

```ts
function linkAt(rel: Relationship, story: StoryLine, chapterId: Id | null): Relationship
```

A link as it stands at a chapter (null: the start of the book). The very same one when nothing has changed it yet.

### `linksAt` <sub>function</sub>

```ts
function linksAt(project: StoryLine & Pick<Project, 'relationships'>, chapterId: Id | null): Relationship[]
```

Every link as it stands at a chapter (null: the start of the book).

### `stagesOf` <sub>function</sub>

```ts
function stagesOf(rel: Relationship, story: StoryLine): LinkStage[]
```

Every way a link stands, in story order: how it starts, then each step.

### `stagesAround` <sub>function</sub>

```ts
function stagesAround(rel: Relationship, story: StoryLine, chapterId: Id | null): { before?: LinkStage; next?: LinkStage }
```

How a link stood just before a chapter's stage, and what it turns into after it.

### `patchLink` <sub>function</sub>

```ts
function patchLink(project: Project, { link, step }: LinkPart, patch: Partial<Pick<Relationship, 'label' | 'kind' | 'color'>>): Project
```

The project with a link's words, kind or color changed: how it starts, or at one of its steps. Undefined takes a kind or color off.

### `addStep` <sub>function</sub>

```ts
function addStep(project: Project, link: Id, step: Omit<LinkStep, 'id'>): Project
```

The project with a link standing differently from a chapter on. A step already there is replaced.

### `removeStep` <sub>function</sub>

```ts
function removeStep(project: Project, { link, step }: LinkPart): Project
```

The project without one step of a link: it stands as it did before it.

---

## src/domain/links.ts

[Source](../src/domain/links.ts)

Several links between the same two cards. Links have no direction, so A to
B and B to A are the same pair. Of a pair's links, the first in
`Project.relationships` is the top one: it's the one drawn when the canvas
shows one line per pair.

### `samePair` <sub>function</sub>

```ts
function samePair(a: Pick<Relationship, 'from' | 'to'>, b: Pick<Relationship, 'from' | 'to'>): boolean
```

Whether two links join the same two cards, either way round.

### `linksBetween` <sub>function</sub>

```ts
function linksBetween(project: Pick<Project, 'relationships'>, from: Id, to: Id): Relationship[]
```

Every link between two cards, the top one first.

### `twinLink` <sub>function</sub>

```ts
function twinLink(project: Pick<Project, 'relationships'>, from: Id, to: Id, label: string): Relationship | undefined
```

The link between two cards that already says this (ignoring case), if there is one. A link with no words says nothing, so a second one is a twin too.

### `moveLink` <sub>function</sub>

```ts
function moveLink(project: Project, id: Id, to: number): Project
```

The project with a link moved to a place among its pair's (0 makes it the top one). Links of other pairs stay where they are.

### `pairNote` <sub>function</sub>

```ts
function pairNote(project: Pick<Project, 'relationships'>, from: Id, to: Id): string
```

The writer's note on two linked cards, empty without one. It belongs to the pair: which of their links keeps it doesn't matter.

### `setPairNote` <sub>function</sub>

```ts
function setPairNote(project: Project, from: Id, to: Id, text: string): Project
```

The project with the note on two linked cards changed (blank takes it off). Cards without a link can't have one.

### `removeLink` <sub>function</sub>

```ts
function removeLink(project: Project, id: Id): Project
```

The project without a link. The pair's note goes on to another of their links; with the last one, it goes too.

---

## src/domain/pictures.ts

[Source](../src/domain/pictures.ts)

Pictures and new pages in a chapter's text. Both are blocks of their own
among the paragraphs, so they move with the writing round them rather than
belonging to a page number.

A picture's data is with the project's other images, under an id of its own
sort (`pic_…`). Snapshots, versions and the page's undo can all bring a
picture back into the text, so these are kept once they've been added.

### `PICTURE` <sub>const</sub>

```ts
const PICTURE = 'picture'
```

The picture block's name in a chapter's content.

### `PAGE_BREAK` <sub>const</sub>

```ts
const PAGE_BREAK = 'pageBreak'
```

The new-page block's name: what follows it starts at the top of a page.

### `PictureSize` <sub>type</sub>

```ts
type PictureSize = 'text' | 'page'
```

Where a picture stands: among the words, or on a page to itself out to the edges.

### `LEAST_SHARE` <sub>const</sub>

```ts
const LEAST_SHARE = 10
```

The narrowest a picture among the words can be, in percent of the text's width.

### `SMALL_SHARE` <sub>const</sub>

```ts
const SMALL_SHARE = 50
```

What the "Small" button makes a picture.

### `clampShare` <sub>function</sub>

```ts
const clampShare = (share: number) => …
```

A picture's width in percent, whole and within bounds.

### `PictureInfo` <sub>interface</sub>

```ts
interface PictureInfo {
  /** Its data's id in `Project.images`. */
  image: Id
  /** The file it came from. */
  name: string
  size: PictureSize
  /** How wide it is among the words, in percent of the text's width. Kept, but not used, while it fills a page. */
  share: number
  /** Set under it. A full page has no room for one. */
  caption: string
  /** What it shows, for people who can't see it. */
  alt: string
  /** Its own size, in pixels. */
  w: number
  h: number
}
```

What a picture block says.

### `readPicture` <sub>function</sub>

```ts
function readPicture(attrs: Record<string, unknown> | undefined): PictureInfo
```

A picture block's attributes, whatever state they're in.

### `isPictureId` <sub>function</sub>

```ts
const isPictureId = (id: Id) => …
```

Whether an image is one from the text (see the file comment).

### `picturesOf` <sub>function</sub>

```ts
const picturesOf = (images: Record<Id, string> | undefined): Record<Id, string> => …
```

The images that came from the text.

---

## src/domain/research.ts

[Source](../src/domain/research.ts)

The research shelf: quotes, images and links the writer keeps for the book,
each attached to the codex entries and chapters it's for. Kept beside the
codex, not in it: research isn't the story, so it's never counted as story
facts, and never sent to the companion.

Pure list editing here; images are stored with the project's other images
(`Project.images`) and dropped once no item shows them.

### `ResearchDraft` <sub>type</sub>

```ts
type ResearchDraft = Pick<ResearchItem, 'kind'> & Partial<Pick<ResearchItem, 'text' | 'source' | 'url' | 'image' | 'attachedTo'>>
```

What a new item starts with: its kind and whatever it was made from.

### `newResearchItem` <sub>function</sub>

```ts
function newResearchItem(draft: ResearchDraft, now = new Date()): ResearchItem
```

A new item for the shelf, added now.

### `researchOf` <sub>function</sub>

```ts
function researchOf(project: Pick<Project, 'research'>): ResearchItem[]
```

The shelf, newest last (empty when there's none).

### `addResearch` <sub>function</sub>

```ts
function addResearch(project: Project, item: ResearchItem): Project
```

The project with an item put on the shelf (last, as the newest).

### `updateResearch` <sub>function</sub>

```ts
function updateResearch(project: Project, id: Id, patch: Partial<Pick<ResearchItem, 'text' | 'source' | 'url'>>): Project
```

The project with an item changed. Text and source are trimmed; an empty source is removed.

### `removeResearch` <sub>function</sub>

```ts
function removeResearch(project: Project, id: Id): Project
```

The project without an item (its image, if no one else shows it, is dropped by the store).

### `attachResearch` <sub>function</sub>

```ts
function attachResearch(project: Project, id: Id, targetId: Id): Project
```

The project with an item attached to an entry or chapter (no-op if it already is).

### `detachResearch` <sub>function</sub>

```ts
function detachResearch(project: Project, id: Id, targetId: Id): Project
```

The project with an item no longer attached to an entry or chapter.

### `attachmentsOf` <sub>function</sub>

```ts
function attachmentsOf(project: Pick<Project, 'codex' | 'chapters'> & Partial<Pick<Project, 'series'>>, item: ResearchItem): Id[]
```

What an item is attached to that still exists (an entry or chapter deleted
since is skipped, so undoing the delete brings the attachment back). In a
series, chapters of the other books count too: the shelf is the series'.

### `researchFor` <sub>function</sub>

```ts
function researchFor(project: Pick<Project, 'research'>, targetId: Id): ResearchItem[]
```

The items attached to an entry or chapter, newest first.

### `ResearchFilter` <sub>type</sub>

```ts
type ResearchFilter = { type: 'all' } | { type: 'for'; id: Id } | { type: 'loose' }
```

Which items the shelf shows: all, those attached to one entry or chapter, or those attached to nothing.

### `shelfItems` <sub>function</sub>

```ts
function shelfItems(project: Pick<Project, 'research' | 'codex' | 'chapters'> & Partial<Pick<Project, 'series'>>, filter: ResearchFilter, query = ''): ResearchItem[]
```

The items a filter and a search show, newest first. The search looks in the
text, source and address, ignoring case.

### `cleanUrl` <sub>function</sub>

```ts
function cleanUrl(input: string): string | null
```

A link's address as typed, made whole: "example.com/page" gains "https://".
- **Returns:** The address, or null when it isn't a web address (only http and https open).

### `linkSite` <sub>function</sub>

```ts
function linkSite(url: string): string
```

A link's site, for showing beside its title: "en.wikipedia.org" (without "www.").

### `RESEARCH_KIND_LABELS` <sub>const</sub>

```ts
const RESEARCH_KIND_LABELS: Record<ResearchKind, string> = { quote: 'Quote', image: 'Image', link: 'Link' }
```

What a kind of item is called, for buttons and screen readers.

### `researchLabel` <sub>function</sub>

```ts
function researchLabel(item: ResearchItem, max = 60): string
```

How an item reads in one short line (a quote's start, a link's title or site, an image's caption).

---

## src/domain/series.ts

[Source](../src/domain/series.ts)

Series: several books sharing one world. The world (the codex, the links
between entries, the book's own kinds of entry and link, the research
shelf, its calendar and languages, the dictionary and the house style) is kept once for the series;
each book keeps its own chapters, canvas, notes, regions, ideas, goals and
links that touch a chapter or note. See docs/plans/series.md.

In memory a book of a series is an ordinary `Project` (the world joined
in, `series` set), so everything else works on it unchanged. Pure rules
here: splitting a book into the world and the book's own part for saving,
joining them when opening, and the series' story order (facts that change
in book one carry into book two).

### `WORLD_FIELDS` <sub>const</sub>

```ts
const WORLD_FIELDS
```

The parts of a project that belong to the world, kept once for the whole series.

### `WorldField` <sub>type</sub>

```ts
type WorldField = (typeof WORLD_FIELDS)[number]
```

One of the world's parts.

### `SeriesWorld` <sub>type</sub>

```ts
type SeriesWorld = Pick<Project, WorldField> & {
  info: SeriesInfo
  /** Links between two entries. */
  relationships: Relationship[]
  /** Pictures the world shows: entry faces and research pictures. */
  images: Record<Id, string>
}
```

What the series keeps for every book: its list of books and the shared world.

### `BookPart` <sub>type</sub>

```ts
type BookPart = Omit<Project, WorldField | 'series'>
```

A book's own part: the project without the world (its links touch a chapter or note; its pictures are strips, maps and its cover).

### `isWorldLink` <sub>function</sub>

```ts
function isWorldLink(link: Pick<Relationship, 'from' | 'to'>, codex: Project['codex']): boolean
```

Whether a link belongs to the world (both ends are entries) rather than to one book.

### `syncBook` <sub>function</sub>

```ts
function syncBook(info: SeriesInfo, project: Pick<Project, 'id' | 'title' | 'chapterOrder' | 'chapters'>): SeriesInfo
```

The series' list with the open book's title and chapters as they are now.

### `splitSeries` <sub>function</sub>

```ts
function splitSeries(project: Project): { world: SeriesWorld; book: BookPart }
```

A book of a series split for saving: the world (with the series' list
brought up to date) and the book's own part. A picture both use goes to
both. Throws for a project that isn't in a series.

### `joinSeries` <sub>function</sub>

```ts
function joinSeries(world: SeriesWorld, book: BookPart): Project
```

A book of a series as one project: its own part with the world joined in.
Links to an entry the series no longer has (deleted while another book was
open) are dropped.

### `newSeries` <sub>function</sub>

```ts
function newSeries(project: Pick<Project, 'id' | 'title' | 'chapterOrder' | 'chapters'>, title: string): SeriesInfo
```

A new series holding one book.

### `seriesTitleProblem` <sub>function</sub>

```ts
function seriesTitleProblem(title: string): string | null
```

Why a series name can't be used, or null.

### `newBookOf` <sub>function</sub>

```ts
function newBookOf(project: Project, title: string): Project
```

A new book for the series of `project`: the shared world, one empty
chapter, and of the open book only what's about its author and the date its story day 1 is. Its series' list has it last.

### `moveBook` <sub>function</sub>

```ts
function moveBook(info: SeriesInfo, bookId: Id, toIndex: number): SeriesInfo
```

The series' list with one book moved to `toIndex`.

### `storyOrder` <sub>function</sub>

```ts
function storyOrder(project: Pick<Project, 'id' | 'chapterOrder' | 'series'>): Id[]
```

Every chapter of the series in story order: the books in reading order,
the open book's chapters as they are now. Just the book's for a book
that isn't in a series.

### `bookStart` <sub>function</sub>

```ts
function bookStart(project: Pick<Project, 'id' | 'chapterOrder' | 'series'>): number
```

Where the open book starts in the series' story order (0 for a book alone, or the first).

### `chapterLabel` <sub>function</sub>

```ts
function chapterLabel(project: Pick<Project, 'id' | 'chapterOrder' | 'chapters' | 'series'>, chapterId: Id): string | null
```

A chapter's short name anywhere in the series: "Ch 3: The Wake" in the
open book, "Book Two, Ch 3: The Wake" in another. Null when the series has
no such chapter.

### `codexScope` <sub>function</sub>

```ts
function codexScope(project: Pick<Project, 'series'>): string
```

How deleting an entry is described: from this book's codex, or from the codex every book of the series shares.

---

## src/domain/types.ts

[Source](../src/domain/types.ts)

Core domain model. Everything persisted to disk is described here, so the
on-disk format and the UI never drift apart.

### `Id` <sub>type</sub>

```ts
type Id = string
```

Stable identifier for chapters, codex entries, relationships and projects (e.g. `ch_1a2b3c4d`).

### `ChapterStatus` <sub>type</sub>

```ts
type ChapterStatus = 'draft' | 'revising' | 'done'
```

Where a chapter is in the writing process. Drives the binder's status dot.

### `ChapterMood` <sub>type</sub>

```ts
type ChapterMood =
  | 'tense'
  | 'melancholy'
  | 'euphoric'
  | 'mysterious'
  | 'dread'
  | 'wonder'
```

Intended emotional tone of a chapter. Optional; passed to Lunaris as context.

### `Chapter` <sub>interface</sub>

```ts
interface Chapter { …
```

One chapter of the manuscript. Its `content` is saved to its own file on disk.

### `Part` <sub>interface</sub>

```ts
interface Part {
  id: Id
  /** What it's called ("Part One", "The Crossing"). */
  title: string
}
```

A part or act of the book: a heading over a stretch of its chapters.

### `ChapterPass` <sub>interface</sub>

```ts
interface ChapterPass {
  /** Checklist items ticked off (ids in the pass's `items`). */
  checked?: Id[]
  /** Marked done as a whole (a pass with no checklist). */
  done?: boolean
}
```

One chapter's progress in one revision pass.

### `BuiltinKind` <sub>type</sub>

```ts
type BuiltinKind = 'character' | 'item' | 'location' | 'faction' | 'lore'
```

The kinds every project has: people, things, places, groups, lore.

### `CustomKindId` <sub>type</sub>

```ts
type CustomKindId = `kind_${string}`
```

A kind the writer made for this book ("Spell", "Ship"): `kind_` and a short id.

### `CodexKind` <sub>type</sub>

```ts
type CodexKind = BuiltinKind | CustomKindId
```

What a codex entry is: one of the built-in kinds, or one of the project's own (see `Project.kinds`).

### `FaceShape` <sub>type</sub>

```ts
type FaceShape = 'circle' | 'rounded' | 'diamond' | 'hexagon' | 'octagon'
```

The shapes an entry's face can be cut to (a chapter's wide strip aside).

### `CustomKind` <sub>interface</sub>

```ts
interface CustomKind {
  id: CustomKindId
  /** Its name, singular ("Spell"). */
  label: string
  /** Its tint, from the same set regions use. */
  color: RegionColor
  shape: FaceShape
  /** Details offered as one-click adds on its entries ("Cost", "Range"). */
  fields: string[]
}
```

A kind of codex entry the writer made for this book. Behaves like the
built-in ones that aren't people (no dialogue, no pronouns): its own name,
tint, face shape and the details worth suggesting for it.

### `CodexEntry` <sub>interface</sub>

```ts
interface CodexEntry {
  id: Id
  kind: CodexKind
  name: string
  /** Other names the entry is mentioned by in prose (nicknames, titles). */
  aliases: string[]
  summary: string
  /** Free-form details, e.g. "Voice & Tone", "Ruling Power", "Climate": how they are at the start of the book. */
  fields: Record<string, string>
  /** When they were born, in the story's calendar: their age follows (features/calendar). */
  born?: StoryDate
  /** Details that change as the story goes on ("Status: dead", from chapter 9). See features/codex/facts.ts. */
  changes?: FactChange[]
  /** The other cards it's linked with, in the writer's own order; any not in it come after, as they were made. */
  linkOrder?: Id[]
  /** Always include in AI context, regardless of mentions. */
  pinned?: boolean
  /** The entry's picture (an id in `Project.images`): a portrait, a crest, a view. */
  image?: Id
  /** Wide art across the top of its panel (an id in `Project.images`). */
  art?: Id
  /** Which slice of the art shows, 0 (its top) to 100 (its bottom); the middle without it. */
  artAt?: number
}
```

A codex entry: a character, item, place, faction or piece of lore.
The context engine sends relevant entries to Lunaris (see buildContext).

### `FactChange` <sub>interface</sub>

```ts
interface FactChange {
  id: Id
  /** The detail it changes (a key of `fields`). */
  field: string
  /** From this chapter on (in manuscript order), until a later change. */
  chapterId: Id
  value: string
}
```

A detail of an entry that reads differently from a chapter on.

### `Snapshot` <sub>interface</sub>

```ts
interface Snapshot {
  id: Id
  chapterId: Id
  /** ISO timestamp. */
  takenAt: string
  /** Writer's label, or an automatic one like "Before restore". */
  label: string
  /** Chapter title at the time. */
  title: string
  content: JSONContent
  wordCount: number
  /**
   * Taken automatically: how the chapter stood when this sitting (session)
   * first changed it. The id is the sitting's; see features/snapshots/sessions.ts.
   */
  session?: string
}
```

A saved version of one chapter's text. Stored outside the project file
(`snapshots/<chapterId>.json`), so they don't slow down normal saves.

### `Relationship` <sub>interface</sub>

```ts
interface Relationship {
  id: Id
  from: Id
  to: Id
  label: string
  /** What kind of link it is (family, rival…), drawn in its own line; none is a plain link. See domain/linkKinds.ts. */
  kind?: LinkKind
  /** The writer's note on the two cards, kept on one of their links (`pairNote` and `setPairNote` in domain/links.ts). */
  note?: string
  /** How it changes as the story goes on; its own words, kind and color are how it starts. See domain/linkSteps.ts. */
  steps?: LinkStep[]
  /** This one link's own color; without it, its kind's. */
  color?: LinkColor
  /** The side of `from`'s card the line leaves from, if the writer drew it from one (else the facing side). */
  fromSide?: CardSide
  /** The side of `to`'s card the line arrives at, if the writer drew it to one. */
  toSide?: CardSide
}
```

A link between two codex entries, or between two chapters, drawn as a line
on the canvas. The label is optional (links don't need words). Two cards can
have several (sisters, and rivals too): see domain/links.ts.

### `LinkStep` <sub>interface</sub>

```ts
interface LinkStep {
  id: Id
  /** From this chapter on, in story order. */
  chapterId: Id
  label: string
  kind?: LinkKind
  color?: LinkColor
}
```

How a link stands from a chapter on, until a later step.

### `BuiltinLinkKind` <sub>type</sub>

```ts
type BuiltinLinkKind = 'family' | 'romance' | 'ally' | 'rival'
```

The kinds of link every book has.

### `CustomLinkKindId` <sub>type</sub>

```ts
type CustomLinkKindId = `link_${string}`
```

A kind of link the writer made: `link_` and an id safe in CSS class names.

### `LinkKind` <sub>type</sub>

```ts
type LinkKind = BuiltinLinkKind | CustomLinkKindId
```

A kind of link: built in, or the book's own.

### `LinkColor` <sub>type</sub>

```ts
type LinkColor = RegionColor | `#${string}`
```

A link's color: one of the tints, which follow the skin, or one the writer picked (`#rrggbb`), the same on every skin.

### `LineStyle` <sub>type</sub>

```ts
type LineStyle = 'solid' | 'dashed' | 'dotted' | 'dash-dot' | 'bold'
```

How a kind of link's line is drawn, so kinds differ by more than color.

### `CustomLinkKind` <sub>interface</sub>

```ts
interface CustomLinkKind {
  id: CustomLinkKindId
  label: string
  color: LinkColor
  line: LineStyle
}
```

A kind of link the book adds ("Debt", "Oath").

### `SavedView` <sub>interface</sub>

```ts
interface SavedView {
  id: Id
  name: string
  /** The canvas point at the middle of the view, and the zoom (so a resized window still lands on it). */
  center: { x: number; y: number; zoom: number }
  /** Kinds of card hidden (the canvas filter's card types). */
  hidden: string[]
  /** Kinds of link hidden (link kind ids, or "link" for plain links). */
  hiddenLinks: string[]
  /** Whether it's a view of the Storyline layout rather than the free one. */
  storyline: boolean
}
```

A named canvas view: where to look, and which kinds of card and link to show.

### `SeriesBook` <sub>interface</sub>

```ts
interface SeriesBook {
  /** The book's project id (its folder under books/ is named after it). */
  id: Id
  title: string
  /** Its chapters in order, with their titles: enough to place facts and research from it while another book is open. */
  chapters: { id: Id; title: string }[]
}
```

A book of a series, as the series lists it (see domain/series.ts).

### `SeriesInfo` <sub>interface</sub>

```ts
interface SeriesInfo {
  id: Id
  title: string
  /** The books in reading order. */
  books: SeriesBook[]
}
```

The series a book belongs to: kept in memory on the book, saved as series.json (see domain/series.ts).

### `Cutting` <sub>interface</sub>

```ts
interface Cutting {
  id: Id
  /** The passage: whole paragraphs, or for part of one (`inline`) the words with their formatting. */
  content: JSONContent[]
  /** Part of a paragraph, put back among the words of another. */
  inline?: true
  /** Its words alone, one paragraph per line: shown, searched, and looked for in the book. */
  text: string
  /** The chapter it came from, and its title then (the chapter may be deleted since). */
  chapterId: Id
  chapterTitle: string
  /** When it was cut (ISO time). */
  cut: string
  /** The chapter it was last put back into from the drawer. */
  putBackIn?: Id
}
```

A passage cut from a chapter and kept in the drawer. See features/cuttings/cuttings.ts.

### `EditorEditRun` <sub>interface</sub>

```ts
interface EditorEditRun {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
}
```

Some words an editor put in, and how they look. A line break in them is `\n`.

### `EditorEdit` <sub>interface</sub>

```ts
interface EditorEdit {
  id: Id
  chapterId: Id
  /** Who made it, and when (ISO, or '' when the file doesn't say). */
  author: string
  date: string
  /** The paragraphs it touches, as they were sent: usually one. */
  paras: string[]
  /** The paragraphs before and after those, shortened, to tell repeats of a paragraph apart. */
  around: [string, string]
  /** What it takes out: from a character of the first paragraph to one of the last. */
  from: number
  to: number
  /** What it puts there, a paragraph at a time: the first and last join what's around them. */
  insert: EditorEditRun[][]
  /** What the writer decided; missing while it waits. */
  status?: 'accepted' | 'rejected'
}
```

A tracked change from a returned Word file, for the writer to accept or
reject. It says where it goes by the words that were sent, not by a
position, so it's found again as the chapter changes (features/editorEdits).

### `ReadNote` <sub>interface</sub>

```ts
interface ReadNote {
  /** `open`: a question raised; `close`: one settled; `card`: the text goes against a codex entry. */
  kind: 'fact' | 'event' | 'open' | 'close' | 'card'
  note: string
  /** The words it rests on, as they stand in the chapter; '' when they weren't found. */
  quote: string
  /** For `card`: the entry. */
  entryId?: Id
}
```

What was noted while reading a chapter for the whole-book read-through (features/bookRead).

### `FindingKind` <sub>type</sub>

```ts
type FindingKind = 'contradiction' | 'card' | 'hole' | 'thread'
```

What a whole-book read-through can find.

### `FindingPlace` <sub>interface</sub>

```ts
interface FindingPlace {
  chapterId: Id
  quote: string
}
```

A passage a find points at: a chapter, and the words in it ('' for the chapter as a whole).

### `BookFinding` <sub>interface</sub>

```ts
interface BookFinding {
  id: Id
  kind: FindingKind
  note: string
  places: FindingPlace[]
  /** The codex entry the text goes against. */
  entryId?: Id
  /** `dismissed`: set aside, and left out of later reads; `noted`: left in the margin. */
  status?: 'dismissed' | 'noted'
}
```

Something a whole-book read-through found, and what the writer did with it.

### `BookRead` <sub>interface</sub>

```ts
interface BookRead {
  notes: Record<Id, { hash: string; notes: ReadNote[] }>
  findings: BookFinding[]
  /** When it last finished (ISO). */
  readAt?: string
}
```

The whole-book read-through: what was noted in each chapter (with a fingerprint of its text then), and what came of it.

### `ResearchKind` <sub>type</sub>

```ts
type ResearchKind = 'quote' | 'image' | 'link'
```

What a piece of research is: words from somewhere, a picture, or a web page.

### `ResearchItem` <sub>interface</sub>

```ts
interface ResearchItem {
  id: Id
  kind: ResearchKind
  /** The quote itself; a link's title; an image's caption. May be empty for links and images. */
  text: string
  /** Where a quote is from (a book and page, a person). */
  source?: string
  /** A link's address (http or https). */
  url?: string
  /** An image's id in `Project.images`. */
  image?: Id
  /** The codex entries and chapters it's for, in the order it was attached. */
  attachedTo: Id[]
  /** When it was put on the shelf (ISO time). */
  added: string
}
```

A piece of research on the shelf: kept beside the codex, not in it, and
attached to the entries and chapters it's for. See domain/research.ts.

### `CardSide` <sub>type</sub>

```ts
type CardSide = 'top' | 'right' | 'bottom' | 'left'
```

A side of a canvas card, where links attach.

### `CanvasLayout` <sub>interface</sub>

```ts
interface CanvasLayout {
  /** The writer's free layout. Never changed by organizing. */
  positions: Record<Id, { x: number; y: number }>
  /** Cards not placed yet start close together (canvas/startSpots.ts). Missing in books arranged before that. */
  close?: boolean
  /** Organized by chapter: chapters on a spine in story order, entries under their chapters. */
  organized?: boolean
  /** The writer's adjustments to entries in the organized layout (kept apart from `positions`). */
  organizedPositions?: Record<Id, { x: number; y: number }>
}
```

Where cards sit on the workspace canvas. Missing ids get auto-placed.

### `CompanionMemory` <sub>interface</sub>

```ts
interface CompanionMemory {
  id: Id
  text: string
  /** When it was remembered (ms since 1970). */
  at: number
}
```

Something the writer told the companion to remember (features/memory):
only ever added with their OK, and seen and deleted in Settings.

### `CanvasNote` <sub>interface</sub>

```ts
interface CanvasNote {
  id: Id
  /** What it says (plain text; line breaks kept). */
  text: string
}
```

A free note on the canvas: a thought, a reminder, a question. Not part of the codex.

### `RegionColor` <sub>type</sub>

```ts
type RegionColor = 'plain' | 'rose' | 'amber' | 'green' | 'violet' | 'blue'
```

A region's tint (each borrows a kind's color token, or a neutral one).

### `CanvasRegion` <sub>interface</sub>

```ts
interface CanvasRegion {
  id: Id
  /** Its name (may be empty). */
  label: string
  color: RegionColor
  /** Width and height in canvas units. */
  size: { w: number; h: number }
  /** A map drawn as its background (an id in `Project.images`): cards placed over it. See features/canvas/regionMaps.ts. */
  map?: Id
  /** How strongly the map shows: faded (the default, so cards over it read easily) or at full strength. */
  mapStrength?: 'faded' | 'full'
}
```

A named area behind cards on the canvas. Its place is in `canvas.positions`
like a card's; which cards are in it is decided by where they are, never stored.

### `BookDetails` <sub>interface</sub>

```ts
interface BookDetails {
  subtitle?: string
  publisher?: string
  /** The paperback's ISBN, as typed. */
  isbn?: string
  isbnEbook?: string
  /** The cover's image: an id in `Project.images`. */
  cover?: Id
  /** Pages before the story, as plain text (a blank line starts a paragraph). */
  copyright?: string
  dedication?: string
  epigraph?: string
  /** Pages after it. */
  acknowledgements?: string
  aboutAuthor?: string
  alsoBy?: string
}
```

What a finished book says about itself beyond its chapters. Each is absent until it's filled in.

### `Project` <sub>interface</sub>

```ts
interface Project { …
```

A whole project as held in memory. See repository.ts for how it's split into files on disk.

### `StoryMonth` <sub>interface</sub>

```ts
interface StoryMonth {
  id: Id
  name: string
  days: number
}
```

A month of the story's calendar.

### `StoryCalendar` <sub>interface</sub>

```ts
interface StoryCalendar {
  months: StoryMonth[]
  /** Names of the weekdays, in order; empty for none. */
  weekdays: string[]
  /** Which weekday the first day of year 0 is, as an index: where the week falls. */
  weekdayShift: number
  /** Written after the year ("AC"). */
  era?: string
}
```

The story's own calendar. Every year is the same length.

### `StoryDate` <sub>interface</sub>

```ts
interface StoryDate {
  year: number
  /** A month's id. */
  month?: Id
  day?: number
}
```

A date in the story's calendar. Only the year when that's all that's known.

### `LanguageSounds` <sub>interface</sub>

```ts
interface LanguageSounds {
  consonants: string[]
  vowels: string[]
  /** What can close a syllable; empty uses the consonants. */
  endings: string[]
  /** Syllable shapes: `C` a consonant, `V` a vowel, `F` an ending ("CVF"). */
  shapes: string[]
  /** Fewest and most syllables in a word. */
  syllables: [number, number]
}
```

The sounds a language's words are made of. The earlier in a list, the more a sound is used.

### `LanguageWord` <sub>interface</sub>

```ts
interface LanguageWord {
  id: Id
  word: string
  meaning: string
}
```

A word of a language, and what it means ("river, stream").

### `Language` <sub>interface</sub>

```ts
interface Language {
  id: Id
  name: string
  sounds: LanguageSounds
  words: LanguageWord[]
  /** Grammar and anything else, as the writer's notes. */
  notes: string
}
```

A language of the story's world.

### `PlotThread` <sub>interface</sub>

```ts
interface PlotThread {
  id: Id
  name: string
  /** Its color in tags and the timeline (the region tints). */
  color: RegionColor
}
```

A plot thread: a storyline (a mystery, a romance, a feud) followed through the book.

### `BuiltinStructureId` <sub>type</sub>

```ts
type BuiltinStructureId = 'threeAct' | 'fiveAct' | 'sevenPoint' | 'beatSheet' | 'journey' | 'circle' | 'fourTurns' | 'crises' | 'romance' | 'mystery'
```

The story structures Inkwell comes with (see features/structure/builtins.ts).

### `OwnStructureId` <sub>type</sub>

```ts
type OwnStructureId = `own:${string}`
```

A structure of the writer's own.

### `StructureId` <sub>type</sub>

```ts
type StructureId = BuiltinStructureId | OwnStructureId
```

Any story structure.

### `SynopsisKind` <sub>type</sub>

```ts
type SynopsisKind = 'page' | 'long' | 'blurb'
```

The lengths a book's synopsis comes in: one page, a longer one, and the blurb for its back.

### `StoryBeat` <sub>interface</sub>

```ts
interface StoryBeat {
  /** Unique across every structure. */
  id: string
  name: string
  /** What happens on it, in a line. */
  about: string
  /** Where it usually falls, as a share of the book (0 to 1). */
  at: number
}
```

One beat of a story structure.

### `OwnStructure` <sub>interface</sub>

```ts
interface OwnStructure {
  id: OwnStructureId
  name: string
  beats: StoryBeat[]
}
```

A story structure of the writer's own, its beats in story order.

### `StoryStructure` <sub>interface</sub>

```ts
interface StoryStructure {
  /** The structure shown; absent when it's turned off. */
  template?: StructureId
  /**
   * The chapter on each beat, by beat id. Beat ids are unique across
   * structures, so switching back finds the same placements.
   */
  beats?: Record<string, Id>
  /** The writer's own structures. */
  own?: OwnStructure[]
}
```

A structure shown beside the outline, and the chapters placed on its beats.

### `RevisionPass` <sub>interface</sub>

```ts
interface RevisionPass {
  id: Id
  name: string
  /** What to check in each chapter; a pass may have none and be marked done whole. */
  items: PassItem[]
}
```

A revision pass (structure, characters, a line edit…) with what to check in each chapter.

### `PassItem` <sub>interface</sub>

```ts
interface PassItem {
  id: Id
  text: string
}
```

One thing to check in a revision pass.

### `IdeaCard` <sub>interface</sub>

```ts
interface IdeaCard {
  id: Id
  /** The idea (plain text; line breaks kept). */
  text: string
  /** Who had it: the writer, or a companion (by id). */
  author: 'writer' | (string & {})
  /** A tint for grouping ideas by eye (the region tints). */
  color?: RegionColor
}
```

A card on the ideas board.

### `IdeasBoard` <sub>interface</sub>

```ts
interface IdeasBoard {
  cards: Record<Id, IdeaCard>
  positions: Record<Id, { x: number; y: number }>
  links: { id: Id; from: Id; to: Id }[]
}
```

The ideas board: a second canvas for brainstorming, so loose ideas never
clutter the story map. Ideas can be linked, tinted, binned, or promoted to
a codex entry or a note on the story map.

### `WritingGoals` <sub>interface</sub>

```ts
interface WritingGoals {
  /** Target length of the finished manuscript, in words. */
  projectWords?: number
  /** Words to write each day. */
  dailyWords?: number
  /** Finish date, `YYYY-MM-DD` (local). With `projectWords`, gives the daily pace needed. */
  deadline?: string
}
```

Writing targets for a project.

### `newId` <sub>function</sub>

```ts
function newId(prefix: string): Id
```

Create a short random id.

- `prefix`: Type tag, e.g. `ch` (chapter), `cx` (codex), `prj` (project).
- **Returns:** e.g. `ch_1a2b3c4d`.

### `PreferredSpelling` <sub>interface</sub>

```ts
interface PreferredSpelling {
  /** The spelling to use ("grey"). */
  use: string
  /** The ones to avoid ("gray"). */
  not: string[]
}
```

A spelling the book uses, in place of others.

### `HouseStyle` <sub>interface</sub>

```ts
interface HouseStyle {
  /**
   * The book's language when it isn't English: a dictionary that comes with
   * Inkwell (`fr`, `pt-BR`…) or one the writer added (`own:` and its id,
   * e.g. `own:de_DE_frami`). Absent for English.
   */
  language?: string
  /** American (the default) or British spelling, for a book in English. */
  spelling?: 'us' | 'uk'
  /** Use the serial comma (true), leave it out (false), or no rule. */
  oxfordComma?: boolean
  /** Preferred spellings, in the order added. */
  prefer?: PreferredSpelling[]
}
```

How a book spells and punctuates. Everything is optional; nothing set means no rule.

---

## src/features/about/AboutDialog.tsx

[Source](../src/features/about/AboutDialog.tsx)

### `AboutDialog` <sub>component</sub>

```ts
function AboutDialog()
```

Help → About Inkwell: the title art, the version, and where Inkwell lives.

---

## src/features/about/aboutStore.ts

[Source](../src/features/about/aboutStore.ts)

Whether the About window is open (Help → About Inkwell).

### `useAboutStore` <sub>const</sub>

```ts
const useAboutStore = create<{ open: boolean }>(() => ({ open: false }))
```

The About window's state.

---

## src/features/ai/ActionsCard.tsx

[Source](../src/features/ai/ActionsCard.tsx)

### `ActionsCard` <sub>component</sub>

```ts
function ActionsCard({ turn, name }: { turn: ConversationTurn & { actions: ChatActionItem[] }; name: string })
```

What a reply did in the project, each as a line saying exactly what, or
why it couldn't be done. What was done together is one undo step, which the
card can undo while nothing has changed since. What she only offers (to keep
a summary, to read the whole book) waits, with Do it / Skip.

---

## src/features/ai/AiPanel.tsx

[Source](../src/features/ai/AiPanel.tsx)

### `AiPanel` <sub>component</sub>

```ts
function AiPanel()
```

The companion window: who they are and what they're doing, what they can
see, the conversation (bubbles, and drafts set apart as cards you can put
into the chapter), and the composer, which offers actions on the selection
when there is one. Problems show up here, in their voice, with a way to fix
them; everything else about the companion and the model lives in Settings.

---

## src/features/ai/ChatNoteLine.tsx

[Source](../src/features/ai/ChatNoteLine.tsx)

### `ChatNoteLine` <sub>component</sub>

```ts
function ChatNoteLine({ turnId, note, name }: { turnId: string; note: string; name: string })
```

The line in a long conversation where the note takes over: everything above
it reaches the model as the note alone. Opens to read the note and put it right.

---

## src/features/ai/EditsCard.tsx

[Source](../src/features/ai/EditsCard.tsx)

### `EditsCard` <sub>component</sub>

```ts
function EditsCard({ turn, name }: { turn: ConversationTurn & { edits: ChatEdit[] }; name: string })
```

The edits a reply proposed, to review: each as a word diff (removed words
struck, added ones marked) with its note, Accept and Dismiss, plus Accept
all. New prose says where it goes. They are marked in the chapter they were asked about while it's open;
nothing changes until accepted, and an accepted edit is one Ctrl+Z away.

---

## src/features/ai/HelpCard.tsx

[Source](../src/features/ai/HelpCard.tsx)

### `HelpCard` <sub>component</sub>

```ts
function HelpCard({ name }: { name: string })
```

Inkwell's answer to "help": what the companion can be asked, in groups,
with the writer's saved prompts. A click puts the words in the message box;
nothing is sent.

---

## src/features/ai/LunarisPeek.tsx

[Source](../src/features/ai/LunarisPeek.tsx)

### `LunarisPeek` <sub>component</sub>

```ts
function LunarisPeek()
```

The companion while their window is hidden: their face peeking in from
behind the window's right edge (for Lunaris, an ear and an eye showing).
Click to bring them back. They react while answering.

---

## src/features/ai/ProviderSettings.tsx

[Source](../src/features/ai/ProviderSettings.tsx)

### `ProviderSettings` <sub>component</sub>

```ts
function ProviderSettings()
```

Model settings form (preset, API style, URL, model, key, how actions are asked for), in Settings → Model.

---

## src/features/ai/SpottedNames.tsx

[Source](../src/features/ai/SpottedNames.tsx)

### `SpottedNames` <sub>component</sub>

```ts
function SpottedNames({ chapter }: { chapter: Chapter })
```

Names in the open chapter that aren't in the codex yet (`findNewNames`),
under the companion's "Seeing" line. Click one to add it as a character,
place, and so on; "Not a name" keeps it from coming up again. Shows nothing
when every name is accounted for.

---

## src/features/ai/actions.ts

[Source](../src/features/ai/actions.ts)

### `AiAction` <sub>interface</sub>

```ts
interface AiAction {
  id: string
  label: string
  /** Needs selected text to make sense. */
  needsSelection: boolean
  /** Reply should be prose only, suitable for inserting into the manuscript. */
  proseOnly: boolean
  prompt: (selection: string) => string
}
```

One-click actions on the editor selection. Each turns into a prompt for Lunaris.

### `AI_ACTIONS` <sub>const</sub>

```ts
const AI_ACTIONS: AiAction[]
```

The actions shown as buttons in the Lunaris panel and in the editor's right-click menu.

---

## src/features/ai/aiStore.ts

[Source](../src/features/ai/aiStore.ts)

### `EditStatus` <sub>type</sub>

```ts
type EditStatus = 'accepted' | 'dismissed' | 'missing'
```

What became of an edit the companion proposed (none yet: waiting for the writer).

### `ChatEdit` <sub>type</sub>

```ts
type ChatEdit = TrackedEdit & { status?: EditStatus }
```

An edit proposed in a reply, and what the writer did with it.

### `ChatActionItem` <sub>interface</sub>

```ts
interface ChatActionItem {
  id: string
  action: ChatAction
  /** None yet: not started, or for the writer to start. `failed`: it couldn't be done (see `note`). */
  status?: 'done' | 'skipped' | 'failed' | 'undone'
  /** Why it failed. */
  note?: string
  /** The actions confirmed together (one undo step) share a group. */
  group?: string
}
```

An action a reply asked to do (see chatActions.ts), and what came of it.

### `ConversationTurn` <sub>interface</sub>

```ts
interface ConversationTurn { …
```

One message in the Lunaris conversation log.

### `KeyStatus` <sub>type</sub>

```ts
type KeyStatus = 'none' | 'loading' | 'saving' | 'saved' | 'error'
```

Where the current API key stands in the OS keychain.

### `ProsePlace` <sub>type</sub>

```ts
type ProsePlace = { after: string } | { replaces: string }
```

Where prose she was asked for goes: after a paragraph with these words ('' for the end of the chapter), or in place of a passage.

### `reachError` <sub>function</sub>

```ts
function reachError(err: unknown): { message: string; detail: string }
```

What the companion says when talking to the model fails: plain words for
the usual causes, and the raw error kept apart as `detail` (shown on request).

### `apiKeySecretName` <sub>function</sub>

```ts
function apiKeySecretName(baseUrl: string): string
```

Keychain entry name for a server's API key. Keyed by host, so switching
between LM Studio, OpenRouter and Anthropic brings back each one's own key.

### `useAiStore` <sub>const</sub>

```ts
const useAiStore
```

Lunaris's conversation and the send pipeline:
selection + chapter + relevant codex -> system prompt -> provider -> streamed reply.

### `recordEditOutcome` <sub>function</sub>

```ts
function recordEditOutcome(editId: string, status: EditStatus)
```

Record what became of a proposed edit wherever it was decided (its card, or
the right-click menu in the prose), so its card shows the same.

### `refreshContextWindow` <sub>function</sub>

```ts
async function refreshContextWindow(): Promise<void>
```

Work out the model's context window: the writer's setting, else what a
local server says, else a guess. Runs when the model changes.

### `checkContextWindow` <sub>function</sub>

```ts
async function checkContextWindow(): Promise<ContextWindow>
```

The context window as it is now: a local server is asked again, since a
model can be loaded anew with another size at any time. Without an answer,
what was known stands.

---

## src/features/ai/asides.ts

[Source](../src/features/ai/asides.ts)

Asides: the companion speaking up, briefly, while you write. Each comes from
the writing itself (the chapter, the goals, the codex), never from earlier
conversations, and each is worked out locally with no model call. This
module decides what's worth saying; the window decides when (after a pause
in typing) and how often (see `useAsides`).

### `AsideKind` <sub>type</sub>

```ts
type AsideKind = 'target' | 'daily' | 'sitting' | 'absent' | 'thread'
```

What an aside is about. Each kind can be turned off in Settings.

### `ASIDE_KINDS` <sub>const</sub>

```ts
const ASIDE_KINDS: readonly { id: AsideKind; label: string }[]
```

The kinds of aside, for Settings.

### `Aside` <sub>interface</sub>

```ts
interface Aside {
  kind: AsideKind
  text: string
  /** A card it's about, to offer a way to it. */
  cardId?: Id
  /** Ways to take it further, offered as chips once you reply. */
  followUps: string[]
}
```

One thing to say.

### `AsideStart` <sub>interface</sub>

```ts
interface AsideStart {
  chapterWords: number
  todayWords: number
  /** Words written since the project was opened (this sitting). */
  sittingWords: number
}
```

How things stood when you opened the chapter: asides celebrate what changed since.

### `SITTING_STEP` <sub>const</sub>

```ts
const SITTING_STEP = 500
```

A sitting milestone every this many words (needs no goals set up).

### `noticeAsides` <sub>function</sub>

```ts
function noticeAsides(project: Project, chapterId: Id, start: AsideStart, today: string, apps: Appearances, sittingWords: number): Aside[]
```

What's worth saying about the chapter being written, most notable first.
Milestones only count when they were crossed during this visit, so opening
a finished chapter says nothing.
- `sittingWords`: Words written since the project was opened, now.

---

## src/features/ai/askRequest.ts

[Source](../src/features/ai/askRequest.ts)

Doing what a plain request asks (requests.ts): doing it, or asking the question with what it needs.

### `useComposerStore` <sub>const</sub>

```ts
const useComposerStore = create<{ fill: string }>()(() => ({ fill: '' }))
```

Words to put in the message box for the writer to send or change (a line of Help).

### `requestScene` <sub>function</sub>

```ts
function requestScene(): RequestScene
```

The project, and where the writer is in it, for reading a request.

### `showHelp` <sub>function</sub>

```ts
function showHelp(asked = 'What can you do?')
```

Show Inkwell's own list of what the companion can be asked, opening her window if it's hidden.

### `runAiAction` <sub>function</sub>

```ts
function runAiAction(action: AiAction, selection: string)
```

Do one of the buttons for the selected text. A rewrite comes back as
changes to the selection, and more of the story as prose to go after it:
nothing is replaced until the writer accepts it.

### `answerPlainly` <sub>function</sub>

```ts
function answerPlainly(message: string): boolean
```

Answer a message in Inkwell itself, when it's a call for help or a request
it knows.
- **Returns:** whether it was; if not, it's a message for the model.

---

## src/features/ai/chatActions.ts

[Source](../src/features/ai/chatActions.ts)

Chat that does things: the pure parts. Asked to ("add Wren as a
character", "link Voss and Mira"), the companion answers with what she'd do
and a fenced block of actions:

```actions
[{"action": "add_entry", "name": "Wren", "kind": "character", "summary": "…"}]
```

What she's asked to do is done straight away, as an undoable step, and shows
as a card saying what was done, with Undo (runActions.ts). Here: the list of actions she may ask for, reading them
out of a reply, and checking each against the project, so the card can say
exactly what will happen, or why it can't.

Two ways in, one set of cards: the actions go as native tools
(`ACTION_TOOLS`, calls read by `actionFromCall`; chatTools.ts adds the ones
for reading and changing text); a model or server that can't take tools
writes the fenced block, which nearly any can (providers/toolSupport.ts).

### `ChatAction` <sub>type</sub>

```ts
type ChatAction =
  | { action: 'add_entry'; name: string; kind: BuiltinKind; summary: string; aliases: string[] }
  | { action: 'update_entry'; name: string; summary?: string; aliases: string[]; details: Record<string, string> }
  | { action: 'link'; from: string; to: string; label: string }
  | { action: 'add_note'; text: string }
  | { action: 'open_chapter'; title: string }
  /** `chapter`: one to open first; without it, the open one. */
  | { action: 'proofread'; scope: 'chapter' | 'selection'; chapter?: string }
  | { action: 'read_through'; chapter?: string; focus?: string }
  | { action: 'add_ideas'; ideas: string[] }
  | { action: 'remember'; text: string; about: 'book' | 'you' }
  | { action: 'summarize'; chapter?: string }
  | { action: 'draft_scene'; chapter?: string; scene?: number; brief?: string; words?: number }
  | { action: 'rehearse'; names: string[]; as?: string; chapter?: string; setup?: string }
  | { action: 'read_book'; fresh?: boolean }
  // These come only from Inkwell itself (requests.ts, summarize.ts); models aren't offered them.
  | { action: 'keep_synopsis'; chapterId: Id; text: string }
  | { action: 'synopsis'; kind: SynopsisKind }
  | { action: 'read_aloud' }
  | { action: 'wrap_up' }
```

An action as the companion asked for it (validated shape, names not yet looked up).

### `ActionPlan` <sub>type</sub>

```ts
type ActionPlan =
  | { ok: true; title: string; detail?: string; waitsFor?: string }
  | { ok: false; title: string; problem: string }
```

What an action will do in this project, for its card; or why it can't.

### `planActions` <sub>function</sub>

```ts
function planActions(project: Project, actions: ChatAction[], canProofread = true, waiting: boolean[] = actions.map(() => true), openChapter?: Id): ActionPlan[]
```

Plan a reply's actions in order: each one may name an entry an earlier one
adds (only those still waiting count; `waiting[i]` false means done or skipped).

### `actionInstructions` <sub>function</sub>

```ts
function actionInstructions(memory = false): string
```

The system-prompt section that says what she can do and how to ask for it.
- `memory`: Memory is on: she may offer to remember things.

### `ACTION_TOOLS` <sub>const</sub>

```ts
const ACTION_TOOLS: ToolSpec[]
```

The actions as native tools, for providers that call tools well. Same names and arguments as the text block.

### `REMEMBER_TOOL` <sub>const</sub>

```ts
const REMEMBER_TOOL: ToolSpec
```

The remember action as a native tool (offered only while memory is on).

### `toolInstructions` <sub>function</sub>

```ts
function toolInstructions(memory = false): string
```

The system-prompt section when she has tools.

### `actionFromCall` <sub>function</sub>

```ts
function actionFromCall(call: Pick<ToolCall, 'name' | 'args'>): ChatAction | null
```

A native tool call as an action, or null if it isn't a usable one.

### `splitActions` <sub>function</sub>

```ts
function splitActions(reply: string): { text: string; actions: ChatAction[]; pending: boolean }
```

Split a reply into what the chat shows and the actions it asks for. Works
while streaming: from the opening fence on nothing is shown, and `pending`
says the actions are still arriving.

### `parseActions` <sub>function</sub>

```ts
function parseActions(block: string): ChatAction[]
```

Read the block's JSON into actions (an array, or one object), dropping what isn't usable.

### `findEntry` <sub>function</sub>

```ts
function findEntry(project: Project, name: string)
```

The codex entry called `name` (or with it as an alias), ignoring case.

### `findChapter` <sub>function</sub>

```ts
function findChapter(project: Project, title: string)
```

The chapter titled `title` (ignoring case), or by number ("chapter 2", "2").

### `planAction` <sub>function</sub>

```ts
function planAction(project: Project, action: ChatAction, canProofread = true, upcoming: string[] = [], openChapter?: Id): ActionPlan
```

What `action` would do in `project`, in plain words for its card, or why
it can't (a name that isn't there, an entry that already exists).
`canProofread`: a chapter is open in the writing view. `upcoming`: names
that earlier actions in the same reply will add, so a link to one of them
is fine once that's done (`waitsFor`). `openChapter`: the one being
written, for what can leave its chapter out.

---

## src/features/ai/chatNote.ts

[Source](../src/features/ai/chatNote.ts)

Remembering a long conversation. The chat goes to the model word for word
for as long as it fits its share of the window. Past that, the oldest
messages are folded into a short note of what was decided, what the writer
wants and what's still open; the rest stay as they were said.

Only the chat is ever folded. Chapters and codex entries are read afresh
for each message, so a note that has drifted can't stand in for the book.

The note sits on the last message it covers (`ConversationTurn.note`), so
it's kept, cleared and encrypted with the conversation.

### `NOTE_MAX_CHARS` <sub>const</sub>

```ts
const NOTE_MAX_CHARS = 2000
```

Longest note kept, in characters: about 300 words.

### `chatRoom` <sub>function</sub>

```ts
function chatRoom(window: number, fixed: number): number
```

Tokens the conversation may use: half the window at most, less when the rest of the request (`fixed`) leaves less.

### `aboutBook` <sub>function</sub>

```ts
const aboutBook = (turns: ConversationTurn[], bookId: string) => …
```

The messages about one book: the panel can still show talk about the one open before it.

### `sinceNote` <sub>function</sub>

```ts
function sinceNote(turns: ConversationTurn[]): { note: string; recent: ConversationTurn[] }
```

The conversation as it goes to the model: the note on what came before, if there is one, and the messages since.

### `toFold` <sub>function</sub>

```ts
function toFold(turns: ConversationTurn[], room: number): ConversationTurn[]
```

The messages to fold into the note now: none while everything fits in
`room` tokens. Otherwise enough of the oldest that the rest take half of
it, so it's a while until the next time. The last exchange always stays.

### `notePieces` <sub>function</sub>

```ts
function notePieces(turns: ConversationTurn[], window: number): string[]
```

The folded messages as text, in pieces the model can take in.

### `noteMessages` <sub>function</sub>

```ts
function noteMessages(note: string, piece: string): ChatMessage[]
```

The request that brings the note up to date with a piece of the conversation.

### `cleanNote` <sub>function</sub>

```ts
function cleanNote(text: string): string
```

A note as it's kept: trimmed, without a code fence, at most NOTE_MAX_CHARS (cut at a line).

### `withNote` <sub>function</sub>

```ts
function withNote(turns: ConversationTurn[], id: string, note: string): ConversationTurn[]
```

The turns with the book's note moved to `id`, the last message it now covers.

### `notePrompt` <sub>function</sub>

```ts
function notePrompt(note: string): string
```

The system-prompt section with the note, or '' without one.

---

## src/features/ai/chatTools.ts

[Source](../src/features/ai/chatTools.ts)

What the companion can call on while she answers, and what she's told came
of it. Besides the actions (chatActions.ts), she can read a chapter, look
something up in the codex, mark changes in a chapter's text and offer new
prose for it. What's asked for in the project is done straight away (one
Undo puts it back); the writer's own prose changes only when they accept it.

### `TEXT_TOOLS` <sub>const</sub>

```ts
const TEXT_TOOLS: ToolSpec[]
```

Reading and writing: the tools that aren't things to do in the project.

### `chatTools` <sub>function</sub>

```ts
function chatTools(memory: boolean): ToolSpec[]
```

Every tool to offer.

### `CallScene` <sub>interface</sub>

```ts
interface CallScene {
  project: Project
  openChapter?: Id
  canProofread: boolean
  memory: boolean
  /** Most characters of a chapter to hand over at once. */
  room: number
}
```

What the writer is looking at, for a call to work with.

### `CallOutcome` <sub>type</sub>

```ts
type CallOutcome =
  | { kind: 'told'; result: string }
  | { kind: 'edits'; result: string; chapterId: Id; edits: ProposedEdit[] }
  | { kind: 'action'; action: ChatAction }
  | { kind: 'failed'; result: string; action?: ChatAction; problem?: string }
```

What a call comes to: words for the model, and what is to be done or shown.

### `isLong` <sub>function</sub>

```ts
const isLong = (action: ChatAction) => …
```

Whether an action is work of its own, to begin once the reply is over.

### `isOffer` <sub>function</sub>

```ts
const isOffer = (action: ChatAction) => …
```

Whether an action is only offered when it's the model's idea to call it: reading a whole book takes long and may cost, and nothing is remembered without a yes.

### `inParts` <sub>function</sub>

```ts
function inParts(chapter: string, room: number): string[]
```

A chapter's text in parts of at most `room` characters, broken between paragraphs.

### `answerCall` <sub>function</sub>

```ts
function answerCall(call: ToolCall, { project, openChapter, canProofread, memory, room }: CallScene): CallOutcome
```

Work out what a call comes to. Nothing is changed here.

### `writtenCalls` <sub>function</sub>

```ts
function writtenCalls(reply: string, tools: ToolSpec[]): { calls: ToolCall[]; text: string }
```

Tool calls a model wrote out in its reply rather than made:
`<tool_call>{"name": …}</tool_call>`, or a reply that is only such an object.
- **Returns:** the calls, and the reply without them.

---

## src/features/ai/chatWork.ts

[Source](../src/features/ai/chatWork.ts)

Longer work the companion does in the chat, outside the conversation: a
chapter's summary, a scene's first draft. Each piece writes its own reply;
several take turns, and Stop (or a failure) ends the ones still waiting.

### `WorkReply` <sub>interface</sub>

```ts
interface WorkReply {
  /** Change its reply in the chat. */
  update: (patch: Partial<ConversationTurn>) => void
  /** Ask the model; `onText` gets what has come so far. Throws when stopped or when the answer is empty. */
  ask: (messages: ChatMessage[], opts: { temperature: number; think?: boolean; clean: (reply: string) => string; onText?: (soFar: string) => void }) => Promise<string>
}
```

What a piece of work has to work with.

### `ChatWork` <sub>interface</sub>

```ts
interface ChatWork {
  chapterId?: Id
  start?: Partial<ConversationTurn>
  run: (reply: WorkReply) => Promise<void>
}
```

A piece of work: the chapter it's about, how its reply starts, and what it does. One with a `speaker` leaves the companion's own face alone.

### `workInChat` <sub>function</sub>

```ts
function workInChat(work: ChatWork): boolean
```

Do a piece of work in the chat, after any already waiting.
- **Returns:** false when she's busy answering a message.

---

## src/features/ai/context/buildContext.ts

[Source](../src/features/ai/context/buildContext.ts)

The context engine. Instead of pasting the whole codex into every prompt
(v1's approach, which overflows small local models), it picks the entries
that matter right now and fits them into a token budget:

  1. pinned entries (always)
  2. entries mentioned in the selection
  3. whoever the chapter is seen through (an "I" never says their name)
  4. the writer's own canvas notes linked to the chapter, if they chose
     to share them (Settings → Companion)
  5. entries mentioned in the surrounding chapter text
  6. what links two entries that are both in by now, and the writer's note on them

Most-relevant entries go first, so if the budget runs out, the least
relevant ones are the ones dropped.

### `ContextInput` <sub>interface</sub>

```ts
interface ContextInput {
  codex: CodexEntry[]
  chapter?: Pick<Chapter, 'title' | 'synopsis' | 'mood'>
  /** When it happens, as a date of the story's calendar (`chapterDate`). */
  when?: string
  /** Whose eyes the chapter is seen through (`povContext`). */
  pov?: PovContext
  /** Plain text of the active chapter (or the part around the cursor). */
  chapterText: string
  selection: string
  /** Ids the writer explicitly pinned for this conversation. */
  pinnedIds?: string[]
  /** Canvas notes linked to the chapter (`linkedNotes`), when the writer shares them. */
  notes?: CanvasNote[]
  /** What links entries at this point in the story, and the writer's notes on them: those between two entries that are both sent go along. */
  links?: ToldLink[]
  /** Max tokens for header + notes. Default 1500, sized for small local models. */
  tokenBudget?: number
  /** The story's own languages: the meaning of any of their words in the text goes along. */
  languages?: Language[]
  /** The book's own kinds, so their entries are labeled by name ("[spell]"). */
  kinds?: CustomKind[]
}
```

What the context engine looks at for one request.

### `BuiltContext` <sub>interface</sub>

```ts
interface BuiltContext {
  /** Ready to append to the system prompt. */
  text: string
  /** Entries that fit, most relevant first (shown as "Used N notes"). */
  included: CodexEntry[]
  /** Relevant entries that didn't fit the budget. */
  dropped: CodexEntry[]
  /** Linked notes that fit. */
  includedNotes: CanvasNote[]
  /** Estimated tokens used. */
  tokens: number
}
```

The engine's result.

### `countMentions` <sub>function</sub>

```ts
function countMentions(entry: CodexEntry, text: string): number
```

How many times any of the entry's names appear in `text` as whole words.

### `formatEntry` <sub>function</sub>

```ts
function formatEntry(entry: CodexEntry, kinds?: CustomKind[]): string
```

One compact line per entry, e.g.
`- [character] Mira (aka the thief): A young courier… | Voice: dry, quick`

### `NOTE_CONTEXT_MAX` <sub>const</sub>

```ts
const NOTE_CONTEXT_MAX = 600
```

Longest note sent; longer ones are cut.

### `linkedNotes` <sub>function</sub>

```ts
function linkedNotes(project: Pick<Project, 'notes' | 'relationships'> & Partial<Pick<Project, 'chapters' | 'threads'>>, chapterId: Id): CanvasNote[]
```

The writer's own notes on a chapter: what the plot grid plans for it
("The heist: Mira hides the key"), then the canvas notes linked to it, in
the order they were linked. Empty notes are left out.

### `formatNote` <sub>function</sub>

```ts
function formatNote(note: CanvasNote): string
```

One line per note, its line breaks joined with " / " and cut at `NOTE_CONTEXT_MAX`.

### `noteLabel` <sub>function</sub>

```ts
function noteLabel(note: CanvasNote): string
```

A short name for a note, for "Seeing": its first line, in quotes, cut at 30 characters.

### `buildContext` <sub>function</sub>

```ts
function buildContext(input: ContextInput): BuiltContext
```

Rank codex entries by relevance and fit them into the token budget.
Score = pinned 1000 + mentions in selection x 50 + mentions in chapter x 1;
entries scoring 0 are left out entirely. Linked notes score 40 each, so
they come before entries the chapter only mentions now and then, and whoever
the chapter is seen through 45.

- `input`: Codex, chapter, text and selection to look at.
- **Returns:** The prompt text plus which entries were included or dropped.

---

## src/features/ai/context/window.ts

[Source](../src/features/ai/context/window.ts)

Context awareness: how much a model can take in at once (its context
window), and fitting each chat request into it. On a small local model the
story notes get a smaller share and the oldest messages are left out first,
rather than the server cutting the request off wherever it likes.

### `WindowSource` <sub>type</sub>

```ts
type WindowSource = 'set' | 'detected' | 'guess'
```

Where a window size came from.

### `ContextWindow` <sub>interface</sub>

```ts
interface ContextWindow {
  tokens: number
  source: WindowSource
  /** Said with it in settings ("from LM Studio", "Ollama's default"). */
  note?: string
}
```

A model's context window, in tokens, and how it's known.

### `LOCAL_DEFAULT_WINDOW` <sub>const</sub>

```ts
const LOCAL_DEFAULT_WINDOW = 4096
```

What local servers give a model unless told otherwise (LM Studio's and Ollama's default).

### `WINDOW_SIZES` <sub>const</sub>

```ts
const WINDOW_SIZES = [2048, 4096, 8192, 16384, 32768, 65536, 131072, 200000] as const
```

Sizes offered in settings.

### `guessWindow` <sub>function</sub>

```ts
function guessWindow(config: Pick<ProviderConfig, 'kind' | 'baseUrl' | 'contextWindow'>): ContextWindow
```

The window when nothing better is known: the writer's setting, else a
cautious guess (Anthropic's 200k, a local server's 4k, 32k for other cloud services).

### `formatTokens` <sub>function</sub>

```ts
function formatTokens(n: number): string
```

A tidy size for people: "4k", "128k", "200k".

### `replyReserve` <sub>function</sub>

```ts
function replyReserve(window: number): number
```

Tokens kept free for the reply: a quarter of the window, between 512 and 4096.

### `notesBudget` <sub>function</sub>

```ts
function notesBudget(window: number): number
```

Tokens the story notes may use in the prompt (`buildContext`'s budget): 15% of the window, between 600 and 4000.

### `chapterBudget` <sub>function</sub>

```ts
function chapterBudget(window: number): number
```

Characters of a whole chapter a request may carry: half the window, at about four a token.

### `FittedRequest` <sub>interface</sub>

```ts
interface FittedRequest {
  /** The conversation to send (oldest messages left out if needed). */
  messages: ChatMessage[]
  /** Messages left out to fit. */
  dropped: number
  /** Estimated tokens of everything sent (system prompt, conversation, `extra`). */
  tokens: number
  /** Tokens the request may use: the window less the reply's share. */
  limit: number
  /** Still over the limit with only the newest message left. */
  over: boolean
}
```

A request fitted to a window.

### `fitConversation` <sub>function</sub>

```ts
function fitConversation(system: string, conversation: ChatMessage[], window: number, extra = 0): FittedRequest
```

Leave out the oldest messages until the request fits the window, keeping
the conversation opening with the writer (as chat templates want) and
always keeping the newest message.
- `extra`: Tokens sent besides the messages (tools offered, for one).

### `detectWindow` <sub>function</sub>

```ts
async function detectWindow(config: Pick<ProviderConfig, 'baseUrl' | 'model'>, fetchFn: typeof appFetch = appFetch): Promise<ContextWindow | null>
```

Ask a local server how large a window the model has. LM Studio says what
the loaded model was given (`/api/v0/models/<id>`, or the list of models
when it doesn't know the name); Ollama's `/api/show`
gives a `num_ctx` if the model sets one, else its default applies. Null
for cloud services, or if neither answers.

---

## src/features/ai/edits.ts

[Source](../src/features/ai/edits.ts)

### `ProposedEdit` <sub>interface</sub>

```ts
interface ProposedEdit {
  /** Exact words from the passage. When adding: the end of the paragraph it follows ('' for the end of the chapter). */
  quote: string
  /** What to put in their place ('' deletes them). */
  replacement: string
  /** A few words on why, if she gave any. */
  note: string
  /** New prose to put in after the quote's paragraph, rather than a change to the quote. */
  add?: true
}
```

One change the companion proposed, as parsed from her reply.

### `MAX_PASSAGE_CHARS` <sub>const</sub>

```ts
const MAX_PASSAGE_CHARS = 12_000
```

Most characters of a selection sent with a message.

### `passageInstructions` <sub>function</sub>

```ts
function passageInstructions(passage: string, opts: { chapter?: boolean; max?: number; proseOnly?: boolean; tools?: boolean } = {}): string
```

The system-prompt section that attaches the writer's selection, or the
whole chapter, and says how to propose changes to it.
- `opts.max`: Most characters to include (more for a chapter in a large window).
- `opts.proseOnly`: The reply is to be prose for the chapter, so there are no edits to propose.
- `opts.tools`: Changes are proposed with a tool call rather than a block in the reply.

### `splitEdits` <sub>function</sub>

```ts
function splitEdits(reply: string): { text: string; edits: ProposedEdit[]; pending: boolean }
```

Split a reply into what the chat shows and the edits it carries. Works on a
reply still streaming in: from the block's opening fence on, nothing is
shown, and `pending` says the edits are still arriving.
Also accepts the edits in a ```json block whose items have quote/replacement.

### `parseEdits` <sub>function</sub>

```ts
function parseEdits(block: string): ProposedEdit[]
```

Read the block's JSON into edits, dropping malformed and no-op items.

### `editsFrom` <sub>function</sub>

```ts
function editsFrom(data: unknown[]): ProposedEdit[]
```

Read items into edits, dropping malformed and no-op ones.

### `pairParagraphs` <sub>function</sub>

```ts
function pairParagraphs(before: string, after: string): ProposedEdit[]
```

A rewrite of a passage as one edit a paragraph: the first with the first,
and so on. Paragraphs left over at the end of the new text go in with the
last one; ones left over in the old text are cut.

### `DiffPart` <sub>interface</sub>

```ts
interface DiffPart {
  kind: 'same' | 'del' | 'add'
  text: string
}
```

A run of words in a word diff.

### `tokens` <sub>function</sub>

```ts
const tokens = (s: string) => …
```

Words and the spaces after them, so joining the parts gives back the text.

### `wordDiff` <sub>function</sub>

```ts
function wordDiff(before: string, after: string): DiffPart[]
```

A word-level diff of `before` into `after`, for showing a proposed edit:
unchanged runs, removed runs and added runs, in reading order. One or two
unchanged words between changes count as changed.
(Longest common subsequence on words; edits are short, so this stays cheap.)

---

## src/features/ai/history.ts

[Source](../src/features/ai/history.ts)

### `alternate` <sub>function</sub>

```ts
function alternate(history: ChatMessage[]): ChatMessage[]
```

Ready the conversation for a model: many chat templates (local models
especially) need it to open with the writer and alternate turns. An aside
can open it, and can follow a reply, so turns in a row from the same side
are joined, and a conversation that opens with the companion gets a small
stage direction first.

---

## src/features/ai/placeEdits.ts

[Source](../src/features/ai/placeEdits.ts)

### `TrackedEdit` <sub>type</sub>

```ts
type TrackedEdit = ProposedEdit & { id: string }
```

A proposed edit with the id it's tracked by in the chat and in the editor.

### `placeEdits` <sub>function</sub>

```ts
function placeEdits(editor: Editor, edits: TrackedEdit[], near?: { from: number; to: number }): string[]
```

Mark proposed edits in the open chapter, each where its quote is found
(inside one paragraph, on text no other mark covers). Paragraphs inside
`near` (the selection they were asked about) are searched first. New prose
is drawn after its quote's paragraph, or at the end of the chapter.
- **Returns:** the ids of edits whose quote isn't in the text.

---

## src/features/ai/providers/anthropic.ts

[Source](../src/features/ai/providers/anthropic.ts)

### `createAnthropicProvider` <sub>function</sub>

```ts
function createAnthropicProvider(config: ProviderConfig): ChatProvider
```

Native Anthropic Messages API (streaming).

---

## src/features/ai/providers/index.ts

[Source](../src/features/ai/providers/index.ts)

### `createProvider` <sub>function</sub>

```ts
function createProvider(config: ProviderConfig): ChatProvider
```

Build the provider for a config's `kind`, behind the send gate (see sendGate.ts).

### `PROVIDER_PRESETS` <sub>const</sub>

```ts
const PROVIDER_PRESETS: { label: string; config: ProviderConfig }[]
```

Presets shown in settings. Local first.

---

## src/features/ai/providers/openaiCompatible.ts

[Source](../src/features/ai/providers/openaiCompatible.ts)

### `CallInPieces` <sub>interface</sub>

```ts
interface CallInPieces {
  id: string
  name: string
  args: string
}
```

A tool call as it streams in: its arguments are JSON, a bit at a time.

### `readCall` <sub>function</sub>

```ts
function readCall({ id, name, args }: CallInPieces): ToolCall
```

A finished tool call, its arguments read; or marked unreadable.

### `createOpenAICompatibleProvider` <sub>function</sub>

```ts
function createOpenAICompatibleProvider(config: ProviderConfig): ChatProvider
```

Covers LM Studio, Ollama, KoboldCpp, llama.cpp server, Groq, OpenRouter,
OpenAI and anything else that speaks /chat/completions.

---

## src/features/ai/providers/post.ts

[Source](../src/features/ai/providers/post.ts)

Sending a request to a server that may not know every setting in it.
Servers and models differ in what they accept (some turn down a
temperature, some a way to switch thinking off); a setting that's turned
down is left out, now and from then on.

### `postJson` <sub>function</sub>

```ts
async function postJson(url: string, init: { headers: Record<string, string>; signal?: AbortSignal }, body: Record<string, unknown>, optional: Record<string, RegExp>): Promise<Response & { body: ReadableStream<Uint8Array> }>
```

Post `body` as JSON, leaving out an `optional` setting the server refuses.
- `optional`: Settings that can go, each with how a refusal names it.
- **Returns:** the answer.
@throws with the status and the server's words when it fails for another reason.

---

## src/features/ai/providers/sendGate.ts

[Source](../src/features/ai/providers/sendGate.ts)

The gate every request to a model passes through (`createProvider` wraps
each provider in it). Requests to a model on this computer or the writer's
own network always go. For anything else (a cloud service), the app can
install a check (`setSendCheck`) that blocks it ("local models only") or
shows the writer exactly what would be sent first.

### `hostOf` <sub>function</sub>

```ts
function hostOf(baseUrl: string): string
```

The host part of a server address, lowercased, or '' if it isn't a URL.

### `isLocalServer` <sub>function</sub>

```ts
function isLocalServer(baseUrl: string): boolean
```

Whether a server is on this computer or the writer's own network:
localhost, loopback and private addresses (10.x, 172.16–31.x, 192.168.x,
link-local, IPv6 unique-local), and `.local` / `.localhost` / `.lan` /
`.home.arpa` names. Anything else counts as a cloud service, including an
address that can't be read.

### `SendHeld` <sub>class</sub>

```ts
class SendHeld
```

A request that wasn't sent on purpose: blocked by "local models only", or
the writer chose not to send it. Its message is meant to be shown as is.

### `PendingSend` <sub>interface</sub>

```ts
interface PendingSend {
  host: string
  model: string
  request: ChatRequest
}
```

What a cloud request is about to send, for the check to look at.

### `SendCheck` <sub>type</sub>

```ts
type SendCheck = (pending: PendingSend) => Promise<void>
```

Decides whether a cloud request may go: resolves to send it, throws `SendHeld` (or aborts) not to.

### `setSendCheck` <sub>function</sub>

```ts
function setSendCheck(fn: SendCheck | null): void
```

Install the app's check for cloud requests (or `null` to let everything through, as in tests).

### `gated` <sub>function</sub>

```ts
function gated(provider: ChatProvider, config: ProviderConfig): ChatProvider
```

Wrap a provider so each request to a cloud server passes the installed check first.

### `modelErrorText` <sub>function</sub>

```ts
function modelErrorText(err: unknown): string
```

The words for a failed model request outside the chat: the message of a
held request, or of a model that ran out of room, as it is; else "Couldn't reach the model: …".

---

## src/features/ai/providers/sse.ts

[Source](../src/features/ai/providers/sse.ts)

### `readSseData` <sub>function</sub>

```ts
async function* readSseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string>
```

Parse a server-sent-events body into the `data:` payloads it contains.

---

## src/features/ai/providers/thinking.ts

[Source](../src/features/ai/providers/thinking.ts)

### `RanOut` <sub>class</sub>

```ts
class RanOut
```

Nothing was answered: the model used all the room it had on thinking (its message is meant to be shown as is).

### `withoutThinking` <sub>function</sub>

```ts
function withoutThinking(onThinking?: () => void): { push: (piece: string) => string; end: () => string }
```

Takes the `<think>…</think>` some servers leave in the text out of a reply
as it streams.
- `onThinking`: Called for each piece of thinking.

---

## src/features/ai/providers/toolSupport.ts

[Source](../src/features/ai/providers/toolSupport.ts)

When to use the provider's own tool calling, and when the companion should
write her actions as a block of text instead (see features/ai/chatActions.ts).

Tool calling is what models are trained for, and lets her see what came of
each thing she did, so it's used unless the writer says otherwise. A server
or model that turns tools down gets the text block, then and afterwards.

### `toolsRefused` <sub>function</sub>

```ts
function toolsRefused(config: Pick<ProviderConfig, 'baseUrl' | 'model'>): void
```

Remember that this server or model turned tools down.

### `usesNativeTools` <sub>function</sub>

```ts
function usesNativeTools(config: Pick<ProviderConfig, 'baseUrl' | 'model' | 'actions'>): boolean
```

Whether requests to this provider offer the companion's actions as tools.

### `toolsUnsupported` <sub>function</sub>

```ts
function toolsUnsupported(err: unknown): boolean
```

Whether a failed request looks like the server or model refusing tools
(so it's worth asking again with the actions as text).

---

## src/features/ai/providers/types.ts

[Source](../src/features/ai/providers/types.ts)

### `ChatMessage` <sub>interface</sub>

```ts
interface ChatMessage {
  /** `tool`: what came of a tool call the model made (`callId` says which). */
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  /** On an assistant message: the tool calls it made. */
  calls?: ToolCall[]
  /** On a tool message: the call it answers. */
  callId?: string
}
```

One chat message in the common format; providers translate it as needed.

### `ToolSpec` <sub>interface</sub>

```ts
interface ToolSpec {
  name: string
  description: string
  /** JSON Schema of an object: the call's arguments. */
  parameters: Record<string, unknown>
}
```

A tool the model may call (native tool calling), described by a JSON Schema for its arguments.

### `ToolCall` <sub>interface</sub>

```ts
interface ToolCall {
  /** Ties the call to its result when that's sent back. */
  id: string
  name: string
  args: Record<string, unknown>
  /** Its arguments couldn't be read (`args` is empty), so the model can be told. */
  unreadable?: true
}
```

A tool call the model made: the tool's name and its parsed arguments.

### `ReplyEnd` <sub>interface</sub>

```ts
interface ReplyEnd {
  /** It ran out of room (the model's window, or its limit) before it was finished. */
  cut: boolean
}
```

How a reply ended.

### `ChatRequest` <sub>interface</sub>

```ts
interface ChatRequest {
  messages: ChatMessage[]
  temperature?: number
  /**
   * The most tokens to write. Leave it out: a model that thinks first spends
   * them on thinking, and the reply stops short or never comes.
   */
  maxTokens?: number
  /**
   * False: answer straight away, for models that think first and servers that
   * let it be turned off (lists, checks and other work that thinking only slows).
   */
  think?: boolean
  /** Aborts the HTTP request and ends the stream. */
  signal?: AbortSignal
  /** Tools the model may call. Calls arrive through `onToolCall`, not as text. */
  tools?: ToolSpec[]
  /** Each complete tool call, once it has finished streaming. */
  onToolCall?: (call: ToolCall) => void
  /** The model has begun to write out a call to this tool (which can take a while: a whole scene, say). */
  onCalling?: (tool: string) => void
  /** The model is thinking before it answers (called as the thoughts arrive; they aren't part of the reply). */
  onThinking?: () => void
  /** The reply is over. */
  onEnd?: (end: ReplyEnd) => void
}
```

A chat completion request.

### `ProviderKind` <sub>type</sub>

```ts
type ProviderKind = 'openai-compatible' | 'anthropic'
```

Wire protocol. `openai-compatible` covers LM Studio, Ollama, KoboldCpp, OpenRouter, Groq and most others.

### `ProviderConfig` <sub>interface</sub>

```ts
interface ProviderConfig {
  kind: ProviderKind
  /** e.g. http://localhost:1234/v1 (LM Studio), http://localhost:11434/v1 (Ollama). */
  baseUrl: string
  model: string
  /** Held in memory; persisted in the OS keychain per server host (see aiStore), never in files. */
  apiKey?: string
  /**
   * How the companion asks to do things in the project (see toolSupport.ts):
   * the provider's own tool calling, a block of text in her reply, or
   * automatic (tool calling, and the block when the server turns tools down). Default 'auto'.
   */
  actions?: ActionsMode
  /** `off`: never let the model think before it answers. Default: in the chat only. */
  thinking?: 'off'
  /**
   * How many tokens the model takes in at once, if the writer set it.
   * Unset: detected from a local server, or guessed (see context/window.ts).
   */
  contextWindow?: number
}
```

Connection settings for one model.

### `ActionsMode` <sub>type</sub>

```ts
type ActionsMode = 'auto' | 'tools' | 'text'
```

See `ProviderConfig.actions`.

### `ChatProvider` <sub>interface</sub>

```ts
interface ChatProvider {
  /** Yields text chunks as they arrive. */
  streamChat(req: ChatRequest): AsyncGenerator<string, void, unknown>
}
```

A backend that can stream chat completions. Add a new protocol by implementing this.

---

## src/features/ai/references.ts

[Source](../src/features/ai/references.ts)

Codex names in the companion's replies: find the entries and chapters a
reply mentions (by name or alias), so the window can show them as chips
that jump to the card. Matching follows the same rules as "who appears
where": whole words, any case.

### `ReferenceTarget` <sub>interface</sub>

```ts
interface ReferenceTarget {
  id: Id
  /** A codex kind, or 'chapter'. */
  kind: CodexKind | 'chapter'
  /** Every name it goes by (name and aliases, or a chapter's title). */
  names: string[]
}
```

Something a reply can point at.

### `ReplyPart` <sub>type</sub>

```ts
type ReplyPart = { text: string; ref?: undefined } | { text: string; ref: ReferenceTarget }
```

A piece of reply text: plain, or naming a target.

### `referenceTargets` <sub>function</sub>

```ts
function referenceTargets(project: Pick<Project, 'codex' | 'chapters' | 'chapterOrder'>): ReferenceTarget[]
```

The codex entries and chapters of a project, as targets.

### `NameMatch` <sub>interface</sub>

```ts
interface NameMatch {
  from: number
  to: number
  target: ReferenceTarget
}
```

A name found in some text: where it is and what it names.

### `createNameMatcher` <sub>function</sub>

```ts
function createNameMatcher(targets: ReferenceTarget[]): (text: string) => NameMatch[]
```

Compile the targets' names once into a finder for any text. Longer names
win ("Captain Voss" over "Voss"); a name inside a word never counts, and a
capitalised name only counts capitalised ("Rain" isn't "the rain stopped";
a name written in lower case, like the alias "the captain", counts either
way). Names under three letters are left alone. Used by the companion's
replies and by names in the prose.

### `splitReferences` <sub>function</sub>

```ts
function splitReferences(text: string, targets: ReferenceTarget[]): ReplyPart[]
```

Split `text` into plain parts and parts naming a target (see `createNameMatcher`).

---

## src/features/ai/requests.ts

[Source](../src/features/ai/requests.ts)

Plain requests: a message that is only a request Inkwell knows ("summarize
this chapter", "open chapter 3") is understood here, without a model, so it
works the same whichever one is used. Actions still end in a card to
confirm. Anything looser returns null and goes to the model as a message.
Pure.

### `RequestScene` <sub>interface</sub>

```ts
interface RequestScene {
  project: Project
  /** The chapter open for writing, if any. */
  openChapter?: Id
  /** The number of the scene the cursor is in, in the open chapter. */
  openScene?: number
  /** The selected text, or ''. */
  selection: string
  /** The companion's name, which may come first ("Lunaris, …"). */
  companion: string
  /** Memory is on, so "remember that…" can be done. */
  memory: boolean
}
```

What a request may refer to.

### `AskKind` <sub>type</sub>

```ts
type AskKind = 'continue' | 'continueHere' | 'feedback' | 'brainstorm' | 'rehearsal' | 'findings' | 'answers'
```

Something she's asked to write or say, where the answer is the result.

### `PlainRequest` <sub>type</sub>

```ts
type PlainRequest = { actions: ChatAction[] } | { ask: AskKind }
```

What a message asks for: actions to confirm (usually one), or a question asked with what it needs.

### `isHelp` <sub>function</sub>

```ts
function isHelp(message: string): boolean
```

Whether a message is only a call for help, which Inkwell always answers itself.

### `plainRequest` <sub>function</sub>

```ts
function plainRequest(message: string, scene: RequestScene): PlainRequest | null
```

What a message asks for, when the whole of it is a request Inkwell knows;
null when it's a message for the model. A question about a request
("should I summarize this?") isn't one.

### `HelpLine` <sub>interface</sub>

```ts
interface HelpLine {
  say: string
  does: string
}
```

One line of Help: what to say, and what comes of it.

### `HelpGroup` <sub>interface</sub>

```ts
interface HelpGroup {
  title: string
  lines: HelpLine[]
}
```

Help, in groups.

### `helpGroups` <sub>function</sub>

```ts
function helpGroups({ project, memory }: Pick<RequestScene, 'project' | 'memory'>): HelpGroup[]
```

Everything she can be asked in so many words, with names from the book where it has them.

---

## src/features/ai/runActions.ts

[Source](../src/features/ai/runActions.ts)

### `canProofreadNow` <sub>function</sub>

```ts
function canProofreadNow(): boolean
```

Whether a chapter is open in the writing view (proofreading needs one).

### `doItems` <sub>function</sub>

```ts
function doItems(turnId: string, items: ChatActionItem[]): (string | null)[]
```

Do some of a reply's actions, together (one undo step), and say on its
card what came of each.
- **Returns:** per action, null when done or why it couldn't be.

### `runActions` <sub>function</sub>

```ts
function runActions(group: string, actions: ChatAction[]): (string | null)[]
```

Do actions, together, so the project changes they
make are one undo step (changes in one tick join one step; see history.ts).
Each is checked again first, as the project may have changed since its card
was drawn.
- **Returns:** per action, null when done or why it couldn't be.

### `canUndoGroup` <sub>function</sub>

```ts
function canUndoGroup(group: string): boolean
```

Whether a group's changes can still be undone from its card: it made a
step, and that step is still the latest (nothing changed since).

### `undoGroup` <sub>function</sub>

```ts
function undoGroup(group: string): boolean
```

Undo a group's changes (see canUndoGroup). @returns false if it couldn't.

---

## src/features/ai/sendReview/SendReviewDialog.tsx

[Source](../src/features/ai/sendReview/SendReviewDialog.tsx)

### `SendReviewDialog` <sub>component</sub>

```ts
function SendReviewDialog()
```

"Show me what's sent": a request to a cloud model, shown before it goes,
exactly as it will be sent (every message, and the actions offered as
tools). Send, don't send, or send and stop asking.

---

## src/features/ai/sendReview/sendReviewStore.ts

[Source](../src/features/ai/sendReview/sendReviewStore.ts)

### `HeldSend` <sub>interface</sub>

```ts
interface HeldSend extends PendingSend {
  id: number
}
```

A cloud request waiting for the writer's say.

### `useSendReviewStore` <sub>const</sub>

```ts
const useSendReviewStore
```

Cloud requests held for review (Settings → Model → "Show me what's sent").

---

## src/features/ai/setup/ConnectOffer.tsx

[Source](../src/features/ai/setup/ConnectOffer.tsx)

### `ConnectOffer` <sub>component</sub>

```ts
function ConnectOffer({ state }: { state: ModelState })
```

In place of an empty chat's questions while there's no model to answer
them: what's missing, and one step to fix it. A single model found running
on this computer is one click away. Help works without a model, so it's
offered too.

---

## src/features/ai/setup/ModelSetup.tsx

[Source](../src/features/ai/setup/ModelSetup.tsx)

### `ConnectionTest` <sub>component</sub>

```ts
function ConnectionTest()
```

"Test connection" under the model settings: runs `testConnection` and
lists each step plainly. If the server listed its models and the one in
settings isn't among them, offers them to pick from.

### `SetupHelp` <sub>component</sub>

```ts
function SetupHelp()
```

Settings → Model → Setup help: model servers running on this computer
(one click to use one), and models that should run well on it, from its
memory and graphics card. Nothing here is sent anywhere.

---

## src/features/ai/setup/localServers.ts

[Source](../src/features/ai/setup/localServers.ts)

Finding model servers on this computer (LM Studio, Ollama, KoboldCpp) and
the models they offer, for one-click setup.

### `KnownServer` <sub>interface</sub>

```ts
interface KnownServer {
  id: 'lmstudio' | 'ollama' | 'kobold'
  label: string
  baseUrl: string
  /** How to start it, when it isn't answering. */
  start: string
}
```

A local server Inkwell knows how to find.

### `LOCAL_SERVERS` <sub>const</sub>

```ts
const LOCAL_SERVERS: readonly KnownServer[]
```

Servers looked for, at their usual addresses.

### `parseModelList` <sub>function</sub>

```ts
function parseModelList(json: unknown): string[]
```

The model names in a `/models` reply: OpenAI's `{data: [{id}]}` or Ollama's `{models: [{name}]}`.

### `ProbeResult` <sub>type</sub>

```ts
type ProbeResult = { reachable: false } | { reachable: true; status: number; models: string[] }
```

What a server said when asked for its models.

### `probeServer` <sub>function</sub>

```ts
async function probeServer(baseUrl: string, opts: { timeoutMs?: number; headers?: Record<string, string>; fetchFn?: typeof appFetch } = {}): Promise<ProbeResult>
```

Ask a server for its models (`GET <baseUrl>/models`), giving up after `timeoutMs`.
- `headers`: Extra headers, such as an API key.

---

## src/features/ai/setup/modelAdvice.ts

[Source](../src/features/ai/setup/modelAdvice.ts)

Which local models should run well on this computer, from its memory and
graphics card (`readSystemInfo`). A starting point, not a verdict: sizes
are for the usual 4-bit downloads, and new models come out all the time.

### `LocalModel` <sub>interface</sub>

```ts
interface LocalModel {
  name: string
  /** Its name in Ollama (`ollama pull <tag>`). */
  ollama: string
  /** What to search for in LM Studio. */
  lmStudio: string
  /** Memory it needs at 4-bit, in GB. */
  size: number
  note: string
}
```

A model worth suggesting for writing.

### `LOCAL_MODELS` <sub>const</sub>

```ts
const LOCAL_MODELS: readonly LocalModel[]
```

Models suggested for writing, smallest first.

### `ModelBudget` <sub>interface</sub>

```ts
interface ModelBudget {
  /** On the graphics card (fast), or the processor and main memory (slower). */
  on: 'gpu' | 'cpu'
  gb: number
  /** The graphics card, when `on` is 'gpu'. */
  gpu?: string
}
```

Where a model would run, and how much memory it would have.

### `modelBudget` <sub>function</sub>

```ts
function modelBudget(info: SystemInfo): ModelBudget | null
```

The memory a model could use: the largest graphics card's own memory if it
has enough, else half the main memory (the rest is for the system and
Inkwell). Null when neither is known.

### `suggestModels` <sub>function</sub>

```ts
function suggestModels(budget: ModelBudget | null, max = 3): LocalModel[]
```

Up to `max` models that fit the budget, largest first. If none fit, the
smallest, so there's always something to try.

### `formatGb` <sub>function</sub>

```ts
function formatGb(gb: number): string
```

A size in GB for people: "12 GB", "7.5 GB".

### `describeSystem` <sub>function</sub>

```ts
function describeSystem(info: SystemInfo): string
```

One line about the computer: "32 GB memory · NVIDIA GeForce RTX 4070 (12 GB)".

---

## src/features/ai/setup/modelReady.ts

[Source](../src/features/ai/setup/modelReady.ts)

Whether there's a model for the companion to talk through, so an empty chat
can offer to connect one instead of suggesting questions it can't answer.
Only servers on this computer or network are asked; a cloud service is never
contacted for this, and counts as ready once it has a key.

### `ModelState` <sub>type</sub>

```ts
type ModelState =
  /** Still looking (a second or two at most). */
  | { is: 'looking' }
  | { is: 'ready' }
  /** Nothing answers at the address in settings. `chosen`: the writer picked this model, so its server is probably just off. */
  | { is: 'off'; chosen: boolean; server?: KnownServer; found?: FoundModels }
  /** The server answers but has no models. */
  | { is: 'empty'; server?: KnownServer; found?: FoundModels }
  /** A cloud service without its key. */
  | { is: 'keyless' }
```

What's known about the model in settings.

### `FoundModels` <sub>interface</sub>

```ts
interface FoundModels {
  server: KnownServer
  models: string[]
}
```

Another server on this computer that has models.

### `chatModels` <sub>function</sub>

```ts
const chatModels = (models: string[]) => …
```

Models that can chat: servers list the ones that only index text too.

### `findModel` <sub>function</sub>

```ts
async function findModel(provider: ProviderConfig, keyStatus: KeyStatus, probe: typeof probeServer = probeServer): Promise<ModelState>
```

Look for the model in settings.
- `probe`: How to ask a server for its models (tests pass their own).

### `useModelState` <sub>function</sub>

```ts
function useModelState(): ModelState
```

The state of the model in settings, looked up again until there is one (and when you come back to the window).

---

## src/features/ai/setup/testConnection.ts

[Source](../src/features/ai/setup/testConnection.ts)

"Test connection" in Settings → Model: checks the model settings step by
step and says plainly what's wrong and what to do. The steps:

  1. the address reads as one (and isn't blocked by "local models only");
  2. the server answers, and which models it has (OpenAI-compatible servers);
  3. the model named in settings is one of them;
  4. a tiny request ("reply with OK") gets an answer.

The last step is a real request, so it goes through the send gate like any other.

### `TestStep` <sub>interface</sub>

```ts
interface TestStep {
  label: string
  ok: boolean | null
  detail?: string
}
```

One step's outcome: passed, failed, or a warning (`ok: null`) that didn't stop the test.

### `TestResult` <sub>interface</sub>

```ts
interface TestResult {
  ok: boolean
  steps: TestStep[]
  models: string[]
}
```

The whole test: whether the model answered, each step, and the server's models if it listed them.

### `TestDeps` <sub>interface</sub>

```ts
interface TestDeps {
  fetchFn?: typeof appFetch
  provider?: typeof createProvider
  /** Whether "local models only" is on. */
  localOnly?: boolean
  /** Plain words for a failed request (`reachError` in the app). */
  explain?: (err: unknown) => string
}
```

What the test needs from outside, so it can be tried without a server.

### `testConnection` <sub>function</sub>

```ts
async function testConnection(config: ProviderConfig, deps: TestDeps = {}): Promise<TestResult>
```

Run the test for a model configuration. Never throws.

---

## src/features/ai/summarize.ts

[Source](../src/features/ai/summarize.ts)

"Summarize this chapter": the companion reads the whole chapter, in parts
when it's long, and writes its summary in the chat, with a card to keep it
as the chapter's synopsis.

### `summarizeChapter` <sub>function</sub>

```ts
function summarizeChapter(chapterId: Id): boolean
```

Summarize a chapter in the chat; several take turns.
- **Returns:** false when she's busy answering a message.

---

## src/features/betaReaders/BetaReadersDialog.tsx

[Source](../src/features/betaReaders/BetaReadersDialog.tsx)

### `BetaReadersDialog` <sub>component</sub>

```ts
function BetaReadersDialog()
```

File → Beta readers…: save a copy readers can comment on but not change,
and bring their comments back onto the prose.

---

## src/features/betaReaders/betaReadersStore.ts

[Source](../src/features/betaReaders/betaReadersStore.ts)

### `PendingComments` <sub>interface</sub>

```ts
interface PendingComments {
  fileName: string
  file: ReturnedFile
  placed: PlacedComments
}
```

A returned copy, read and placed, waiting for the writer to add its comments.

### `useBetaReadersStore` <sub>const</sub>

```ts
const useBetaReadersStore
```

The Beta readers dialog's state (BetaReadersDialog.tsx shows it).

### `BEFORE_COMMENTS` <sub>const</sub>

```ts
const BEFORE_COMMENTS = 'Before beta readers’ comments'
```

The label of the snapshot taken of each chapter before comments are added.

### `namesOf` <sub>function</sub>

```ts
function namesOf(names: string[]): string
```

"Sam and Jo", "Sam, Jo and Ana".

### `readersIn` <sub>function</sub>

```ts
const readersIn = (file: ReturnedFile) => …
```

The readers who wrote comments, in the order they first appear.

### `saveReadersCopy` <sub>function</sub>

```ts
async function saveReadersCopy(): Promise<string | null>
```

Save the readers' copy: the whole book in Word, locked so readers can only
comment.
- **Returns:** Where it was saved, or null if cancelled.

### `readReturnedCopy` <sub>function</sub>

```ts
function readReturnedCopy(bytes: Uint8Array, fileName: string): PendingComments
```

Read a returned copy and work out where its comments go.

### `chooseReturnedCopy` <sub>function</sub>

```ts
async function chooseReturnedCopy(): Promise<boolean>
```

Choose a returned copy; its comments wait in `pending` until they're added.
- **Returns:** Whether one was chosen.

### `addReaderComments` <sub>function</sub>

```ts
async function addReaderComments(): Promise<number>
```

Add the waiting comments to the prose, each chapter snapshotted first.
Comments that couldn't be placed are left out.
- **Returns:** How many were added.

### `addReturnedComments` <sub>function</sub>

```ts
async function addReturnedComments(file: ReturnedFile, label: string): Promise<number>
```

Add a returned copy's comments to the prose, leaving out any it already has.
- `label`: What the snapshot taken of each chapter first is called.
- **Returns:** How many were added.

---

## src/features/betaReaders/locate.ts

[Source](../src/features/betaReaders/locate.ts)

Finding a returned copy's chapters and paragraphs in the book: shared by
readers' comments (placeComments.ts) and an editor's changes
(features/editorEdits).

### `TextBlock` <sub>interface</sub>

```ts
interface TextBlock {
  text: string
  /** Position of each character of `text`; then the block's end. */
  at: number[]
}
```

A textblock's words, and the document position of each character.

### `textBlocks` <sub>function</sub>

```ts
function textBlocks(doc: PMNode, breaks = false): TextBlock[]
```

The chapter's textblocks (paragraphs, headings), their words as the copy
wrote them.
- `breaks`: Scene breaks too, as the "* * *" they are in the copy.

### `chapterIdOf` <sub>function</sub>

```ts
function chapterIdOf(project: Pick<Project, 'chapters' | 'chapterOrder'>, bookmark: string | null, title: string): Id | null
```

The chapter of the book a returned chapter is: by its bookmark, else by its title.

---

## src/features/betaReaders/placeComments.ts

[Source](../src/features/betaReaders/placeComments.ts)

Putting readers' comments back on the prose: each is matched to its
chapter, then to its paragraph (by the paragraph's words, as it was sent),
then to its characters. A paragraph changed since is found by the passage's
own words instead; a comment whose passage can't be found at all goes on the
chapter's first words, quoting the passage it was on. Pure but for the
schema.

### `Placement` <sub>interface</sub>

```ts
interface Placement {
  chapterId: Id
  from: number
  to: number
  comment: ReturnedComment
  /** On its own passage (false: the passage wasn't found, so it's on the chapter's first words). */
  exact: boolean
}
```

A comment and where it goes.

### `PlacedComments` <sub>interface</sub>

```ts
interface PlacedComments {
  placed: Placement[]
  unplaced: ReturnedComment[]
}
```

Where the comments go, and those that can't go anywhere (their chapter isn't in the book).

### `placeComments` <sub>function</sub>

```ts
function placeComments(project: Pick<Project, 'chapters' | 'chapterOrder'>, file: ReturnedFile): PlacedComments
```

Where each comment goes in the book as it is now.
- `file`: The returned copy, read (readReturned.ts).

### `withComments` <sub>function</sub>

```ts
function withComments(content: JSONContent, placements: Placement[], now = new Date()): JSONContent
```

A chapter's content with comments added as prose comments, each by its
reader (`reader:<name>`).
- `now`: When they're added, for comments the file gives no date.

---

## src/features/betaReaders/readReturned.ts

[Source](../src/features/betaReaders/readReturned.ts)

Reading a copy that came back from a beta reader or an editor: the comments
and tracked changes in it, who made them, and exactly where (the chapter,
the paragraph as it was sent, the characters). Pure: bytes in, comments and
changes out.

Chapters are found by the bookmark the readers' copy put on each title
(`iw_<chapter id>`), else by their Heading 1 titles (Google Docs drops
bookmarks). Text put in with tracked changes is left out of the paragraphs
and text taken out is kept, so they read as they were sent; a paragraph
split in two is still one. Replies join the comment they answer.

### `Spot` <sub>interface</sub>

```ts
interface Spot {
  para: number
  offset: number
}
```

A place in the file: a paragraph of a chapter (by its place in the chapter), and a character in it.

### `ReturnedChapter` <sub>interface</sub>

```ts
interface ReturnedChapter {
  /** The bookmark's name (`iw_…`), if the file kept it. */
  bookmark: string | null
  title: string
  paragraphs: string[]
}
```

A chapter of the returned file: its bookmark (if kept), title and paragraphs' text.

### `ReturnedComment` <sub>interface</sub>

```ts
interface ReturnedComment {
  id: string
  author: string
  /** When it was written (ISO), if the file says. */
  date: string
  text: string
  /** Marked done in Word. */
  done: boolean
  /** The chapter it's in (an index into `chapters`), or -1 for before the first chapter (the title page). */
  chapter: number
  start: Spot
  end: Spot
  /** The passage's words (empty for a comment on a point). */
  quote: string
}
```

A reader's comment and the passage it's on.

### `ReturnedFile` <sub>interface</sub>

```ts
interface ReturnedFile {
  chapters: ReturnedChapter[]
  comments: ReturnedComment[]
  /** The tracked changes, in reading order. */
  edits: ReturnedEdit[]
  /** Tracked changes there are but that aren't read: to formatting, and to footnotes. */
  leftOut: { formatting: boolean; footnotes: boolean }
}
```

A returned copy, read.

### `readReturnedDocx` <sub>function</sub>

```ts
function readReturnedDocx(bytes: Uint8Array, fileName: string): ReturnedFile
```

Read the comments and tracked changes of a returned copy (.docx).
@throws When the file isn't a Word document.

---

## src/features/betaReaders/trackedChanges.ts

[Source](../src/features/betaReaders/trackedChanges.ts)

Tracked changes, from the pieces of a chapter's text: what's as it was
sent, what was put in and what was taken out. Pure.

### `ChangeBy` <sub>interface</sub>

```ts
interface ChangeBy {
  author: string
  date: string
}
```

Who made a change, and when (ISO, or '' when the file doesn't say).

### `Piece` <sub>interface</sub>

```ts
interface Piece {
  /** `swap`: part of a word that changed, so it goes out with the old word and in with the new. */
  kind: 'same' | 'ins' | 'del' | 'swap'
  run: EditorEditRun
  brk?: boolean
  /** Whose change it is; missing for `same`. */
  by?: ChangeBy
}
```

A piece of a chapter in the returned file: some text, or the end of a paragraph (`brk`).

### `ReturnedEdit` <sub>interface</sub>

```ts
interface ReturnedEdit extends ChangeBy {
  /** The chapter it's in (an index into the file's chapters), or -1 for before the first. */
  chapter: number
  start: Spot
  end: Spot
  /** The words taken out, with a line break for each paragraph's end. */
  quote: string
  /** What's put in, a paragraph at a time: the first and last join what's around them. */
  insert: EditorEditRun[][]
}
```

One change in a chapter as it was sent: take out what's between two places and put `insert` there.

### `insertText` <sub>function</sub>

```ts
const insertText = (insert: EditorEditRun[][]) => …
```

The words of what's put in, with a line break between paragraphs.

### `changesIn` <sub>function</sub>

```ts
function changesIn(pieces: Piece[], chapter: number, paragraphs: string[]): ReturnedEdit[]
```

A chapter's changes, in order. Changes by one person that touch are one change. `paragraphs` is the chapter as it was sent.

---

## src/features/binder/Binder.tsx

[Source](../src/features/binder/Binder.tsx)

### `Binder` <sub>component</sub>

```ts
function Binder()
```

Chapter list, under its parts if the book has any: click to open, drag to reorder, right-click to add.

---

## src/features/bookDetails/BookDetailsDialog.tsx

[Source](../src/features/bookDetails/BookDetailsDialog.tsx)

### `BookDetailsDialog` <sub>component</sub>

```ts
function BookDetailsDialog()
```

File → Book details…: the title, author and cover, and the pages before and after the story. Changes are kept as they're made.

---

## src/features/bookDetails/CoverPicker.tsx

[Source](../src/features/bookDetails/CoverPicker.tsx)

### `CoverPicker` <sub>component</sub>

```ts
function CoverPicker()
```

The book's cover: shown, chosen, removed. It's kept with the project.

---

## src/features/bookDetails/bookDetails.ts

[Source](../src/features/bookDetails/bookDetails.ts)

What a finished book says about itself beyond its chapters (kept in
`Project.bookDetails`): subtitle, publisher, ISBNs, cover, and the pages
before and after the story. A page exists when it has text. Pure
functions; the window is BookDetailsDialog.tsx.

### `BookPageId` <sub>type</sub>

```ts
type BookPageId = 'copyright' | 'dedication' | 'epigraph' | 'acknowledgements' | 'aboutAuthor' | 'alsoBy'
```

One of the book's own pages.

### `BookPage` <sub>interface</sub>

```ts
interface BookPage {
  id: BookPageId
  label: string
  /** Before the story, or after it (where pages have their label as a title). */
  place: 'front' | 'back'
  placeholder: string
}
```

A page the window offers.

### `BOOK_PAGES` <sub>const</sub>

```ts
const BOOK_PAGES: readonly BookPage[]
```

The pages, in the order a book has them.

### `Matter` <sub>type</sub>

```ts
type Matter = Omit<BookDetails, 'cover'> & {
  /** What the book is about, for stores: its blurb. */
  description?: string
}
```

What an export needs of the details: everything but the cover.

### `pageTitle` <sub>function</sub>

```ts
const pageTitle = (page: BookPage, author: string) => …
```

A page's title in the book ("Also by A. Writer").

### `pagesWith` <sub>function</sub>

```ts
const pagesWith = (matter: Matter | undefined, place: BookPage['place']): { page: BookPage; text: string }[] => …
```

The pages with something on them, in one place.

### `matterOf` <sub>function</sub>

```ts
function matterOf(project: Project): Matter | undefined
```

The book's details for an export, or undefined when it has none.

### `setDetails` <sub>function</sub>

```ts
function setDetails(project: Project, patch: Partial<BookDetails>): Project
```

Change some details. What's left empty is dropped, as is a cover nothing shows any more.

### `setCover` <sub>function</sub>

```ts
function setCover(project: Project, cover: { id: string; data: string } | null): Project
```

Give the book a cover (its image is added to the project), or take it off (null).

### `coverOf` <sub>function</sub>

```ts
function coverOf(project: Project): CoverImage | null
```

The cover's file, or null without one. Its type is told from its bytes.

### `usualCopyright` <sub>function</sub>

```ts
function usualCopyright(author: string, year: number): string
```

The usual wording of a copyright page for a novel.

### `isbnDigits` <sub>function</sub>

```ts
function isbnDigits(isbn: string): string | null
```

An ISBN's digits, if it's a valid one (10 or 13 digits, whose last checks the others).

### `copyrightText` <sub>function</sub>

```ts
function copyrightText(matter: Matter | undefined, format: 'print' | 'ebook'): string
```

The copyright page's text with the format's own ISBN under it, or '' for no page.

---

## src/features/bookDetails/bookDetailsStore.ts

[Source](../src/features/bookDetails/bookDetailsStore.ts)

### `useBookDetailsStore` <sub>const</sub>

```ts
const useBookDetailsStore
```

Whether the Book details window is open (File → Book details…, or from Export).

---

## src/features/bookRead/FindingsCard.tsx

[Source](../src/features/bookRead/FindingsCard.tsx)

### `BookReadPanel` <sub>component</sub>

```ts
function BookReadPanel()
```

The whole-book read-through while it runs, in the companion's panel; and why it stopped, if it did.

### `FindingsCard` <sub>component</sub>

```ts
function FindingsCard({ name }: { name: string })
```

What the last read of the whole book found, in the chat: each with the passages it's about, to look at, note in the margin or set aside.

---

## src/features/bookRead/bookRead.ts

[Source](../src/features/bookRead/bookRead.ts)

Reading the whole book for contradictions, dropped threads and plot holes,
the pure parts. A book is far longer than a model can take in, so:

1. each chapter is read in pieces, and what a later one could contradict,
   forget or leave unexplained is noted, with the words it rests on (kept
   in `Project.bookRead`, so only changed chapters are read again);
2. the notes are compared, every group of chapters with every other;
3. questions the story raises are followed through it to see which are
   never taken up;
4. each find is checked against the passages themselves, and dropped if it
   doesn't hold.

Notes carry short ids ("3a": chapter 3's first), so a reply points at notes
and never has to quote the book from memory.

### `textHash` <sub>function</sub>

```ts
function textHash(text: string): string
```

A short fingerprint of a chapter's text, to tell whether it changed since it was read.

### `chapterText` <sub>function</sub>

```ts
const chapterText = (project: Pick<Project, 'chapters'>, id: Id) => …
```

A chapter's text as it's read.

### `toRead` <sub>function</sub>

```ts
function toRead(project: Project, fresh = false): { written: Id[]; changed: Id[] }
```

Chapters with something written, and which of them have to be read (again).

### `chapterPieces` <sub>function</sub>

```ts
const chapterPieces = (text: string, window: number) => …
```

A chapter in pieces the model can read one at a time, with room for the story notes and its reply.

### `chapterLabel` <sub>function</sub>

```ts
function chapterLabel(project: Project, id: Id): string
```

"Chapter 3, “Ashfall”", with when it happens if the writer said.

### `noteMessages` <sub>function</sub>

```ts
function noteMessages(about: { label: string; pov?: string; names: string[]; part: number; parts: number }, piece: string): ChatMessage[]
```

Ask for the notes on one piece of a chapter. `names`: the codex entries that come up in it.

### `clashMessages` <sub>function</sub>

```ts
function clashMessages(label: string, cards: string[], piece: string): ChatMessage[]
```

Ask where one piece of a chapter goes against the codex. Asked by itself:
small models that take notes at the same time pass over it.
- `cards`: The codex entries that come up in the piece, as they stand there.

### `parseReadNotes` <sub>function</sub>

```ts
function parseReadNotes(reply: string, text: string, codex: CodexEntry[]): ReadNote[]
```

Read a reply into notes. Words that aren't in the text are left off their
note; a clash with a card needs both its words and its card.
@throws if no JSON can be found at all.

### `keepNotes` <sub>function</sub>

```ts
function keepNotes(pieces: ReadNote[][]): ReadNote[]
```

A chapter's notes from all its pieces, cut to what's kept: each piece keeps its most important.

### `allNotes` <sub>function</sub>

```ts
function allNotes(project: Project, read: BookRead): Map<string, Noted>
```

Every note in the book in reading order, by its id ("3a").

### `NoteGroups` <sub>interface</sub>

```ts
interface NoteGroups {
  groups: string[]
  /** Some chapters' lesser notes had to be left out to fit. */
  trimmed: boolean
}
```

The notes as the model is shown them, in groups of whole chapters that fit its window.

### `noteGroups` <sub>function</sub>

```ts
function noteGroups(project: Project, notes: Map<string, Noted>, window: number): NoteGroups
```

Put the notes in groups, chapter by chapter. On a small model a long book keeps only the first notes of each chapter.

### `groupPairs` <sub>function</sub>

```ts
function groupPairs(groups: string[]): string[]
```

Every group beside every other, so any two chapters are compared at least once.

### `compareMessages` <sub>function</sub>

```ts
function compareMessages(title: string, notes: string): ChatMessage[]
```

Ask what in these notes doesn't fit together.

### `parseCompared` <sub>function</sub>

```ts
function parseCompared(reply: string, notes: Map<string, Noted>): BookFinding[]
```

Read a comparison into finds, keeping only those that point at real notes.

### `cardFindings` <sub>function</sub>

```ts
function cardFindings(notes: Map<string, Noted>): BookFinding[]
```

Where the text goes against a card, as noted while reading.

### `openQuestions` <sub>function</sub>

```ts
function openQuestions(project: Project, notes: Map<string, Noted>, window: number): Noted[]
```

The questions to follow through the book: those raised before its last
stretch (the last chapter, or tenth of them), as what's raised there is
still being told, or left open on purpose. When they won't fit, each
chapter's first ones.

### `answeredMessages` <sub>function</sub>

```ts
function answeredMessages(project: Project, open: Noted[], group: string): ChatMessage[]
```

Ask which open questions a group of chapters takes up.

### `parseAnswered` <sub>function</sub>

```ts
function parseAnswered(reply: string): Set<string>
```

The ids in a reply that names some of the open questions.

### `droppedMessages` <sub>function</sub>

```ts
function droppedMessages(project: Project, open: Noted[]): ChatMessage[]
```

Ask which of the questions never taken up a reader would miss.

### `parseDropped` <sub>function</sub>

```ts
function parseDropped(reply: string, open: Noted[]): BookFinding[]
```

Read dropped threads into finds.

### `checkMessages` <sub>function</sub>

```ts
function checkMessages(project: Project, finding: BookFinding): ChatMessage[]
```

Ask whether a find holds, with the passages themselves (and the card, as it stands there) to look at.

### `holds` <sub>function</sub>

```ts
function holds(reply: string): boolean
```

Whether a check says the find holds. One that can't be read leaves it standing.

### `findingKey` <sub>function</sub>

```ts
function findingKey(f: Pick<BookFinding, 'places' | 'entryId' | 'note'>): string
```

What makes two finds the same one: the words they rest on, whatever is said about them.

### `mergeFindings` <sub>function</sub>

```ts
function mergeFindings(found: BookFinding[], before: BookFinding[] = []): BookFinding[]
```

Each find once, keeping what the writer decided about the same one before, and what they set aside even when it isn't found this time.

### `openFindings` <sub>function</sub>

```ts
function openFindings(project: Project): BookFinding[]
```

The finds still to look at, contradictions first, each kind in reading order. Ones whose chapters are gone are left out.

### `stillThere` <sub>function</sub>

```ts
const stillThere = (project: Project, p: FindingPlace) => …
```

Whether a place's words are still in its chapter.

---

## src/features/bookRead/bookReadStore.ts

[Source](../src/features/bookRead/bookReadStore.ts)

The companion's read-through of the whole book (bookRead.ts): it runs beside
the conversation, so the writer can go on writing and talking, and says in
the chat when it's done. What's been read is kept after every chapter, so a
stopped one goes on from there.

### `showFindings` <sub>function</sub>

```ts
function showFindings()
```

Show the last read-through's finds in the chat again.

### `useBookReadStore` <sub>const</sub>

```ts
const useBookReadStore
```

The whole-book read-through: its progress, and running it. The notes and finds live in the project (`Project.bookRead`).

### `goToPlace` <sub>function</sub>

```ts
async function goToPlace(chapterId: Id, quote: string)
```

Open a chapter at a place a find points to.

### `dismissFinding` <sub>function</sub>

```ts
const dismissFinding = (id: Id) => …
```

Set a find aside: it stays away in later reads too.

### `restoreFindings` <sub>function</sub>

```ts
const restoreFindings = (from: Project) => …
```

Bring back every find that was set aside.

### `noteFinding` <sub>function</sub>

```ts
async function noteFinding(finding: BookFinding): Promise<boolean>
```

Leave a find as a comment in the margin, at the last of its places that's still there.
- **Returns:** false when none of its words are in the book any more.

---

## src/features/calendar/BornRow.tsx

[Source](../src/features/calendar/BornRow.tsx)

### `BornRow` <sub>component</sub>

```ts
function BornRow({ entry, asOf }: { entry: CodexEntry; asOf: Id | null })
```

When a character was born, first among their details once the book has a
calendar, with their age at the chapter the card looks at.

---

## src/features/calendar/CalendarDialog.tsx

[Source](../src/features/calendar/CalendarDialog.tsx)

### `CalendarDialog` <sub>component</sub>

```ts
function CalendarDialog()
```

The calendar window (Story → World → Calendar): months, weekdays, and when the book starts.

---

## src/features/calendar/calendar.ts

[Source](../src/features/calendar/calendar.ts)

The story's own calendar: named months and weekdays over the plain numbers
story days are. A chapter keeps its number (`Chapter.storyDay`); here it's
read as a date ("12 Frostfall 412") and back, and with a birth day on a card
its age follows. Kept light: every year is the same length, and there are no
leap rules or moons. Pure.

### `CALENDAR_STARTS` <sub>const</sub>

```ts
const CALENDAR_STARTS: readonly { id: string; label: string; make: () => StoryCalendar }[]
```

Calendars to start from.

### `MONTH_DAYS_MAX` <sub>const</sub>

```ts
const MONTH_DAYS_MAX = 999
```

Longest a month can be.

### `yearLength` <sub>function</sub>

```ts
function yearLength(calendar: StoryCalendar): number
```

Days in a year.

### `calendarOf` <sub>function</sub>

```ts
function calendarOf(project: Dated): StoryCalendar | null
```

The project's calendar, when it has one that can be used.

### `firstDay` <sub>function</sub>

```ts
function firstDay(project: Dated): StoryDate
```

The date story day 1 falls on: the writer's, or the first day of year 1.

### `dateOfDay` <sub>function</sub>

```ts
function dateOfDay(project: Dated, storyDay: number): StoryDate | null
```

The date of a story day; a part of a day ("2.5") is that day.

### `dayOfDate` <sub>function</sub>

```ts
function dayOfDate(project: Dated, date: StoryDate): number | null
```

The story day a date falls on.

### `weekdayOf` <sub>function</sub>

```ts
function weekdayOf(calendar: StoryCalendar, date: StoryDate): number | null
```

Which weekday a date is, or null without weekdays.

### `dateText` <sub>function</sub>

```ts
function dateText(calendar: StoryCalendar, date: StoryDate, weekday = false): string
```

"12 Frostfall 412", with its weekday before it if asked. Only the year when that's all there is.

### `storyDate` <sub>function</sub>

```ts
function storyDate(project: Dated, storyDay: number | undefined): string | null
```

A story day as its date with the weekday, or null without a calendar.

### `parseDate` <sub>function</sub>

```ts
function parseDate(calendar: StoryCalendar, text: string): (Omit<StoryDate, 'year'> & { year?: number }) | null
```

Read a date as typed: "12 Frostfall 412", "Frostfall 12, 412", "12 frost"
(enough of the name to tell), with or without the weekday and the era. A
number alone isn't a date here (see `parseBorn`).

- **Returns:** The date; its year is missing when none was typed. Null if it can't be read.

### `parseDayAsDate` <sub>function</sub>

```ts
function parseDayAsDate(project: Dated, text: string): number | undefined
```

The story day of a date typed on the timeline; without a year, the first such day from story day 1 on.

### `parseBorn` <sub>function</sub>

```ts
function parseBorn(calendar: StoryCalendar, text: string, now: StoryDate): StoryDate | null
```

When someone was born, as typed: a date with its year, a year alone, or
"aged 24", counted back from a date of the story.

### `ageOn` <sub>function</sub>

```ts
function ageOn(calendar: StoryCalendar, born: StoryDate, now: StoryDate): { years: number; about: boolean }
```

How old someone is on a date. `about`: only the year they were born is known. Below 0, they aren't born yet.

### `chapterDay` <sub>function</sub>

```ts
function chapterDay(project: Dated & Pick<Project, 'chapters'>, chapterId: Id | null): StoryDate | null
```

The date a chapter's ages are counted at; one with no story day counts as story day 1. Null without a calendar.

### `ageAt` <sub>function</sub>

```ts
function ageAt(project: Dated & Pick<Project, 'chapters'>, entry: Pick<CodexEntry, 'born'>, chapterId: Id | null): string | null
```

An entry's age at a chapter, in words: "24", "about 24", "not born yet". Null without a calendar or a birth day.

### `withAge` <sub>function</sub>

```ts
function withAge(project: Dated & Pick<Project, 'chapters'>, entry: CodexEntry, chapterId: Id | null): CodexEntry
```

An entry with an Age among its details, when it follows from the calendar. A detail of that name the writer has wins.

### `codexWithAges` <sub>function</sub>

```ts
function codexWithAges(project: Pick<Project, 'codex' | 'chapters'> & Dated & StoryPlace, chapterId: Id | null): CodexEntry[]
```

Every entry as it stands at a chapter, ages and all: what the companion is told.

### `chapterDate` <sub>function</sub>

```ts
function chapterDate(project: Dated & Pick<Project, 'chapters'>, chapterId: Id | null | undefined): string | undefined
```

When a chapter happens, in words for the companion: "Moonday 12 Frostfall 412, dusk". Undefined without a calendar or a day.

### `changeCalendar` <sub>function</sub>

```ts
function changeCalendar(project: Project, patch: Partial<StoryCalendar>): Project
```

The project with its calendar changed. Story day 1 stays the weekday it was,
so a longer month doesn't move the whole story along the week.

### `startOn` <sub>function</sub>

```ts
function startOn(project: Project, date: StoryDate): Project
```

The project with story day 1 on a date, staying on the weekday it was.

### `onWeekday` <sub>function</sub>

```ts
function onWeekday(project: Project, weekday: number): Project
```

The project with story day 1 a certain weekday.

### `calendarNames` <sub>function</sub>

```ts
function calendarNames(calendar: StoryCalendar | undefined): string[]
```

Every name the calendar uses, for the spellchecker.

---

## src/features/calendar/calendarStore.ts

[Source](../src/features/calendar/calendarStore.ts)

### `useCalendarStore` <sub>const</sub>

```ts
const useCalendarStore
```

Whether the calendar window (Story → World → Calendar) is open.

---

## src/features/canvas/CanvasFind.tsx

[Source](../src/features/canvas/CanvasFind.tsx)

### `CanvasFind` <sub>component</sub>

```ts
function CanvasFind({ query, onQuery, count, index, hiddenMatches, onStep }: {
  query: string
  onQuery: (q: string) => void
  /** How many shown cards match. */
  count: number
  /** Which match is framed (0-based). */
  index: number
  /** Matches among cards the filter hides, to say so. */
  hiddenMatches: number
  onStep: (by: 1 | -1) => void
})
```

The canvas Find box (Ctrl+F on the canvas): type to light up the cards that
match and dim the rest; Enter and Shift+Enter step through them, framing
each in turn; Escape closes. Searches only the cards the filter shows.

---

## src/features/canvas/LineSwatch.tsx

[Source](../src/features/canvas/LineSwatch.tsx)

### `LineSwatch` <sub>component</sub>

```ts
function LineSwatch({ info }: { info: Pick<LinkKindInfo, 'color' | 'line'> })
```

A short sample of a kind of link's line, for menus, lists and the filter (a legend as it goes).

---

## src/features/canvas/LinkEdge.tsx

[Source](../src/features/canvas/LinkEdge.tsx)

### `LinkEdge` <sub>component</sub>

```ts
function LinkEdge(props: EdgeProps)
```

A link between two cards: React Flow's curve, with its label beside the
line instead of across it (see linkLabel.ts). One of several between the
same two cards is a `FanEdge`.

---

## src/features/canvas/LinkPairList.tsx

[Source](../src/features/canvas/LinkPairList.tsx)

### `LinkPairList` <sub>component</sub>

```ts
function LinkPairList()
```

The links between two cards, in a small list beside their line (see linkPairStore). Mounted by the canvas.

---

## src/features/canvas/LinkTimeBar.tsx

[Source](../src/features/canvas/LinkTimeBar.tsx)

### `LinkTimeBar` <sub>component</sub>

```ts
function LinkTimeBar()
```

The chapter the canvas shows links as of, as a small slider above its
toolbar: the start of the book, then each chapter, with a tick where a link
changes. Only there once a link changes in this book.

---

## src/features/canvas/SnapGuides.tsx

[Source](../src/features/canvas/SnapGuides.tsx)

### `SnapGuides` <sub>component</sub>

```ts
function SnapGuides({ guides, zoom }: { guides: SnapGuide[]; zoom: number })
```

The lines a dragged card has caught on, a hairline at any zoom.

---

## src/features/canvas/WorkspaceCanvas.tsx

[Source](../src/features/canvas/WorkspaceCanvas.tsx)

### `WorkspaceCanvas` <sub>component</sub>

```ts
function WorkspaceCanvas()
```

The project workspace. Replaces v1's satellite windows: chapters, the
codex and relationships all live on one zoomable board.

---

## src/features/canvas/beside.ts

[Source](../src/features/canvas/beside.ts)

Where something opens: beside what was clicked, inside the room it has.
Pure; the canvas's entry panel and floating cards both use it.

### `Spot` <sub>interface</sub>

```ts
interface Spot {
  side: 'left' | 'right'
  x: number
  y: number
}
```

A place beside something, and which side of it that is: `left` also for one under it, against the room's right side.

### `inset` <sub>function</sub>

```ts
const inset = (a: Area, by: number): Area => …
```

An area with some of its edge taken off all round.

### `overlaps` <sub>function</sub>

```ts
const overlaps = (a: Area, b: Area): boolean => …
```

Whether two areas share any space.

### `besideOf` <sub>function</sub>

```ts
function besideOf(from: Area, size: { w: number; h: number }, room: Area): Spot | null
```

A place for a box beside `from`: on its right with their tops about level;
with no room there, under it at the room's right side, so what's to its left
(the line a name is in) stays clear; else on its left. Null when none has room.
Something clicked outside the room (a list beside it) gets the near edge.

---

## src/features/canvas/buildGraph.ts

[Source](../src/features/canvas/buildGraph.ts)

### `CastMember` <sub>interface</sub>

```ts
interface CastMember {
  id: Id
  name: string
  kind: CodexKind
  /** Their picture (a data URL), if they have one. */
  image?: string
}
```

Who appears in a chapter, for its card.

### `ChapterNode` <sub>type</sub>

```ts
type ChapterNode = Node<{ chapter: Chapter; index: number; cast: CastMember[]; povs?: string[]; image?: string }, 'chapter'>
```

Canvas node for a chapter card; `index` is its position in the manuscript, `povs` the names it's seen through.

### `CodexNode` <sub>type</sub>

```ts
type CodexNode = Node<{ entry: CodexEntry; chapters: number; image?: string }, 'codex'>
```

Canvas node for a codex card; `chapters` is how many chapters mention it.

### `NoteNode` <sub>type</sub>

```ts
type NoteNode = Node<{ note: CanvasNote }, 'note'>
```

Canvas node for a free note.

### `RegionNode` <sub>type</sub>

```ts
type RegionNode = Node<{ region: CanvasRegion }, 'region'>
```

Canvas node for a region: a named area drawn behind the cards.

### `CanvasNode` <sub>type</sub>

```ts
type CanvasNode = ChapterNode | CodexNode | NoteNode | RegionNode
```

Anything on the workspace canvas: a card, or a region behind cards.

### `GraphOptions` <sub>interface</sub>

```ts
interface GraphOptions {
  /** The chapter links are shown as of (null or left out: the start of the book). */
  asOf?: Id | null
  /** `constellation`: links glow like a star chart's lines (styling only; every link curves). */
  relationshipStyle?: 'curve' | 'constellation'
  /** Who appears where (from mentions). Without it, cards show no cast and no counts. */
  appearances?: Appearances
  /** The card in focus: it and what it touches stay bright, one step further softer, the rest dims. */
  focusId?: Id | null
}
```

How the skin wants the graph drawn.

### `CARD_SIZE` <sub>const</sub>

```ts
const CARD_SIZE
```

Rough card sizes (canvas units), for picking the sides two cards face each other on and finding room for a new one.

### `facingSides` <sub>function</sub>

```ts
function facingSides(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): { fromSide: CardSide; toSide: CardSide }
```

The sides two cards face each other on: whichever axis separates their
centers more. Used for lines with no sides of their own.

### `buildGraph` <sub>function</sub>

```ts
function buildGraph(project: Project, options: GraphOptions = {}): { nodes: CanvasNode[]; edges: Edge[] }
```

Turn the project into canvas nodes and edges.

Free layout: cards sit where the writer put them; cards without a saved
position get a default (chapters in rows in manuscript order, codex entries
underneath by kind: see startSpots.ts). Organized (`canvas.organized`):
the chapter spine from storyMap, with the writer's organized nudges.

With a card in focus, lines not touching what's lit dim, and "appears in"
lines join the focused card to its chapters or entries. (Cards learn their
own focus level through context: see cardFocus.ts.)

---

## src/features/canvas/cameraKeys.ts

[Source](../src/features/canvas/cameraKeys.ts)

### `PAN_SPEED` <sub>const</sub>

```ts
const PAN_SPEED = 900
```

Screen pixels a second at full speed.

### `FAST` <sub>const</sub>

```ts
const FAST = 2.5
```

Shift multiplies the speed by this.

### `ZOOM_RATE` <sub>const</sub>

```ts
const ZOOM_RATE = 1.8
```

Zoom changes by this factor each second a zoom key is held.

### `RAMP` <sub>const</sub>

```ts
const RAMP = 0.18
```

Seconds to reach full speed after a key goes down, so a tap nudges and a hold glides.

### `isCameraKey` <sub>function</sub>

```ts
function isCameraKey(code: string): boolean
```

Whether a key (by `code`) moves or zooms the camera.

### `isArrowKey` <sub>function</sub>

```ts
function isArrowKey(code: string): boolean
```

Arrow keys (they also move focus and selections elsewhere, so they're held back in more places than WASD).

### `cameraStep` <sub>function</sub>

```ts
function cameraStep(held: ReadonlySet<string>, seconds: number, fast: boolean, heldFor: number): { dx: number; dy: number; zoomBy: number }
```

How far to move and zoom for one frame.
- `held`: Camera keys held down, by `code`.
- `seconds`: Time since the last frame.
- `fast`: Shift is down: moving and zooming go faster.
- `heldFor`: Seconds since the first of these keys went down (for the ramp).
- **Returns:** The content's shift in screen pixels, and a factor to zoom by (1 = no zoom).

---

## src/features/canvas/canvasFilter.ts

[Source](../src/features/canvas/canvasFilter.ts)

Narrowing the canvas: hide whole kinds of card (Filter), and find cards by
what's written on them (Find). Both are views only; the project never changes.

### `CardType` <sub>type</sub>

```ts
type CardType = 'chapter' | 'note' | CodexKind
```

A kind of card the filter can hide: chapters, notes, or one codex kind.

### `cardTypes` <sub>function</sub>

```ts
function cardTypes(project: Pick<Project, 'kinds'>): CardType[]
```

Every card type in a book, in the order the filter menu lists them: chapters, each kind (its own ones too), notes.

### `cardTypeOf` <sub>function</sub>

```ts
function cardTypeOf(node: CanvasNode): CardType | null
```

A node's card type, or null for a region (not a card: the filter leaves regions alone).

### `filterGraph` <sub>function</sub>

```ts
function filterGraph(
  graph: { nodes: CanvasNode[]; edges: Edge[] },
  hidden: ReadonlySet<CardType>,
  hiddenLinks: ReadonlySet<string> = new Set(),
): { nodes: CanvasNode[]; edges: Edge[] }
```

The graph without hidden kinds of card, without lines to cards that aren't
drawn, and without links of hidden kinds (`hiddenLinks`: link kind ids, or
`PLAIN_LINK`, matched against each link's `data.linkKind`).

### `findCards` <sub>function</sub>

```ts
function findCards(project: Project, query: string, among?: ReadonlySet<Id>): Id[]
```

Cards whose text contains every word of `query` (any case, any order), in
reading order: chapters in story order, then entries by name, then notes. Names matching
come before cards that only mention the words.

### `useCanvasFilterStore` <sub>const</sub>

```ts
const useCanvasFilterStore
```

What the canvas shows: hidden kinds of card and link, and the Find box. Kept for the session, not saved with the project.

---

## src/features/canvas/canvasSelection.ts

[Source](../src/features/canvas/canvasSelection.ts)

### `setSelectAllHandler` <sub>function</sub>

```ts
function setSelectAllHandler(fn: (() => void) | null): void
```

The canvas registers how to select all its cards (null when it unmounts).

### `selectAllCards` <sub>function</sub>

```ts
function selectAllCards(): boolean
```

Select every card on the canvas. False when the canvas isn't showing.

---

## src/features/canvas/cardClick.ts

[Source](../src/features/canvas/cardClick.ts)

### `CardClick` <sub>interface</sub>

```ts
interface CardClick {
  /** The card whose links light up from now on (null: none). */
  focus: Id | null
  /** The entry the open details panel turns to; absent when the panel is left alone. */
  inspect?: Id
}
```

What a click on a card does to the canvas.

### `cardClick` <sub>function</sub>

```ts
function cardClick(
  card: { id: Id; isEntry: boolean },
  now: { focus: Id | null; inspected: Id | null },
  { clicks = 1, adding = false } = {},
): CardClick
```

A click on a card: it lights up what the card is linked to, or puts the
light out again. It never opens the details panel (a double-click, Enter or
the codex does), but one that's already open follows to the entry clicked,
so the panel and the light agree.

`clicks` is the event's `detail`: the second click of a double-click
changes nothing, as the double-click itself comes next. `adding` is Ctrl,
Cmd or Shift, held to select several.

---

## src/features/canvas/cardEdit.ts

[Source](../src/features/canvas/cardEdit.ts)

### `CardEditState` <sub>interface</sub>

```ts
interface CardEditState {
  /** The card whose name is open for typing, if any. */
  editingId: Id | null
  /** End the edit: the typed name, or null to cancel (Escape). */
  finish: (id: Id, typed: string | null) => void
}
```

Which card's name is being typed on the card itself, and how to finish.

### `CardEditContext` <sub>const</sub>

```ts
const CardEditContext = createContext<CardEditState>({ editingId: null, finish: () => {} })
```

Provided by the canvas; cards read it to show their name as a field.

### `useCardEdit` <sub>function</sub>

```ts
function useCardEdit(id: Id): { editing: boolean; finish: (typed: string | null) => void }
```

Whether this card's name is open for typing, and how to finish.

### `setRenameHandler` <sub>function</sub>

```ts
function setRenameHandler(fn: (() => boolean) | null): void
```

The canvas registers how to rename its selected card (null when it unmounts).

### `renameSelectedCard` <sub>function</sub>

```ts
function renameSelectedCard(): boolean
```

Open the selected card's name for typing (F2). False when there's no single selected card.

### `typedName` <sub>function</sub>

```ts
function typedName(typed: string | null): string | null
```

The name to keep when a name edit ends, or null to leave the card as it is.
Nothing typed (or Escape) never removes a card, not even one made just now:
deleting is always done by hand.

### `useFocusSoon` <sub>function</sub>

```ts
function useFocusSoon(field: RefObject<HTMLElement | null>): void
```

Focus a card's field as soon as it can take it. A new card is hidden until
React Flow has measured it, and a hidden field can't take focus, so this
keeps trying briefly.

### `useFinishOnce` <sub>function</sub>

```ts
function useFinishOnce(finish: (typed: string | null) => void): (typed: string | null) => void
```

Finish an edit once: Enter unmounts the field, and the blur that follows mustn't finish again.

---

## src/features/canvas/cardFocus.ts

[Source](../src/features/canvas/cardFocus.ts)

### `FocusLevel` <sub>type</sub>

```ts
type FocusLevel = 'focus' | 'primary' | 'secondary' | 'dim'
```

How a card stands while another (or itself) is in focus; undefined when nothing is.

### `CardFocusContext` <sub>const</sub>

```ts
const CardFocusContext = createContext<(id: Id) => FocusLevel | undefined>(() => undefined)
```

Each card's focus level, provided by the canvas. Focus lives here, not on
React Flow's nodes: changing nodes on every hover made React Flow measure
cards again (they flashed), and keeping old measurements instead left it
without handle positions (the lines vanished). Through context, hovering
only restyles the cards.

### `useCardFocus` <sub>function</sub>

```ts
function useCardFocus(id: Id): FocusLevel | undefined
```

This card's focus level, for its class (`is-focus`, `is-primary`, `is-secondary`, `is-dim`).

---

## src/features/canvas/cardImages.ts

[Source](../src/features/canvas/cardImages.ts)

Pictures on cards: an entry's face (cut to its kind's shape) and a chapter's
strip. Pick a file, drop one on a card, or paste with a card selected; the
writer frames it, and it's stored in the project (see repository.ts).

### `chooseCardImage` <sub>function</sub>

```ts
async function chooseCardImage(cardId: Id): Promise<void>
```

Ask for an image file and frame it for the card.

### `cardImageFromFile` <sub>function</sub>

```ts
async function cardImageFromFile(cardId: Id, file: File): Promise<void>
```

Frame an image file (dropped or pasted) for the card. Says so if it isn't an image.

### `removeCardImage` <sub>function</sub>

```ts
function removeCardImage(cardId: Id): void
```

Take a card's image off.

### `cardImageMenu` <sub>function</sub>

```ts
function cardImageMenu(cardId: Id, what = 'image'): MenuEntry[]
```

Menu entries for a card's image: choose (or change) and remove.

---

## src/features/canvas/cardLabels.ts

[Source](../src/features/canvas/cardLabels.ts)

### `cardLabel` <sub>function</sub>

```ts
function cardLabel(node: CanvasNode, project: Pick<Project, 'kinds'> = {}): string
```

The name a screen reader gives a canvas card, in place of its run-together
text: "Chapter 1: The Lantern Road, draft, 1,240 words, 3 from the codex
appear", "Character: Mira, in 2 chapters", "Note: Check the bridge
scene…", "Region: Act one".

### `cardKeysHint` <sub>function</sub>

```ts
function cardKeysHint(renameKeys: string | undefined): string
```

What a focused card says it can do (read after its name). Cards aren't
deleted by key here, so this replaces React Flow's own "press delete to
remove it". `renameKeys` is the rename shortcut as the writer has it bound.

### `LINK_KEYS_HINT` <sub>const</sub>

```ts
const LINK_KEYS_HINT
```

What a focused link between cards says it can do.

---

## src/features/canvas/cards.tsx

[Source](../src/features/canvas/cards.tsx)

### `LinkPoints` <sub>component</sub>

```ts
function LinkPoints({ skip }: { skip?: CardSide })
```

A card's link points: one on each side, each working both ways (start a
line from any of them, end it on any point of another card). Shown on hover.

### `CardFace` <sub>component</sub>

```ts
function CardFace({ kind, name, image, size, className = '' }: { kind: CodexKind; name: string; image?: string; size: number; className?: string })
```

An entry's face, cut to its kind's shape (circle, rounded square, diamond,
hexagon, octagon) with a thin rim in the kind's color: its picture, or its
initial when it has none. Used on tokens, in a chapter's cast and in the inspector.

### `ChapterCard` <sub>component</sub>

```ts
function ChapterCard({ id, data, selected }: NodeProps<ChapterNode>)
```

A chapter as a page: its number and status, title, synopsis, whose eyes
it's seen through, progress toward its target, and the faces of who and what appears in it. Canvas
cards are previews only: writing always happens in the unscaled WriteView,
because typing inside a zoomed canvas breaks caret, selection and IME.

### `CodexCard` <sub>component</sub>

```ts
function CodexCard({ id, data, selected }: NodeProps<CodexNode>)
```

A codex entry as a token: a round face in its kind's color (a portrait,
later, for characters), its name, and how many chapters it's in. Its
summary shows on hover; click to inspect. Drag from any point onto another
card to link them.

### `NoteCard` <sub>component</sub>

```ts
function NoteCard({ id, data, selected }: NodeProps<NoteNode>)
```

A free note: a thought, a reminder, a question, in the manuscript's face on
a quiet paper card. Double-click (or F2) to write in it; clicking away,
Escape or Ctrl+Enter keeps what's written (a paragraph is too much to lose
to Escape). Links join it to any card.

### `RegionCard` <sub>component</sub>

```ts
function RegionCard({ id, data, selected }: NodeProps<RegionNode>)
```

A region: a named, tinted area behind cards. Only its label takes the
pointer (drag it to move the region and everything in it; double-click or
F2 to rename); the area itself lets clicks through to the canvas, so you can
still pan, box-select and double-click inside it. Selected, it shows resize
handles on its edges and corners.

---

## src/features/canvas/linesAt.ts

[Source](../src/features/canvas/linesAt.ts)

Which lines are under the pointer. Each line has a wide unseen band that
catches a click, so where lines cross or run together the browser gives it
to whichever was painted last. This finds them all, the nearest first.

### `SampledLine` <sub>interface</sub>

```ts
interface SampledLine {
  id: string
  points: Point[]
}
```

A line's id, with points along it.

### `nearestFirst` <sub>function</sub>

```ts
function nearestFirst(lines: SampledLine[], at: Point): string[]
```

The lines' ids by how near each passes to a spot, the nearest first.

### `linesAt` <sub>function</sub>

```ts
function linesAt(at: Point): string[]
```

The ids of the canvas lines whose band is under a point on the screen, the nearest first.

---

## src/features/canvas/linkFan.ts

[Source](../src/features/canvas/linkFan.ts)

Several links between the same two cards, fanned out: the top link keeps
its line, the others arch out on either side of it between the same two
points, and every label finds a place beside its own line, clear of the
other lines, the other labels and the two cards. Pure.

### `Curve` <sub>type</sub>

```ts
type Curve = readonly [Point, Point, Point, Point]
```

A cubic curve's four points.

### `Size` <sub>interface</sub>

```ts
interface Size {
  w: number
  h: number
}
```

A label's size (canvas units).

### `FanData` <sub>interface</sub>

```ts
interface FanData {
  /** The pair's links shown, the top one first, with what each says. */
  links: { id: string; label: string }[]
  /** Which of them this is (0 is the top one). */
  index: number
}
```

What a line in a fan knows about its pair, on its edge's `data.fan`.

### `fanEdges` <sub>function</sub>

```ts
function fanEdges(edges: Edge[], open: boolean): Edge[]
```

Draw one line per pair, or all of them. A pair with several links gets
`data.fan` on its edges; closed, only the top one is drawn. The others take
the top link's points and direction, so they arch around it.

### `fanStep` <sub>function</sub>

```ts
function fanStep(index: number): number
```

Which step out from the top link each one takes: 0, then one below, one above, two below…

### `outward` <sub>function</sub>

```ts
function outward([a, , , d]: Curve): Point
```

Straight out from the line between a curve's ends: up, or right for an upright one.

### `arch` <sub>function</sub>

```ts
function arch(curve: Curve, by: number): Curve
```

The curve arched out so its middle moves by `by`; its ends stay on their points.

### `pathOf` <sub>function</sub>

```ts
function pathOf([a, b, c, d]: Curve): string
```

A curve as an SVG path.

### `pointAt` <sub>function</sub>

```ts
function pointAt([a, b, c, d]: Curve, t: number): Point
```

The point a fraction `t` along a curve.

### `FanLayout` <sub>interface</sub>

```ts
interface FanLayout {
  curves: Curve[]
  /** Each label's centre. */
  spots: Point[]
}
```

Where everything in an open fan goes.

### `fanLayout` <sub>function</sub>

```ts
function fanLayout(top: Curve, labels: readonly Size[], cards: readonly Box[] = []): FanLayout
```

Lay out a fan around the top link's line.

Lines stand far enough apart for a label to fit between two of them where
the pair has room for that. Labels are then placed one by one, the top
link's first: every spot beside (or, as a last resort, on) its line is
weighed by what it would cover, and the cheapest wins.
- `top`: The top link's line.
- `labels`: Each link's label size, the top one first (0 by 0 for none).
- `cards`: The two cards, which labels keep off.

---

## src/features/canvas/linkFanStore.ts

[Source](../src/features/canvas/linkFanStore.ts)

How far the canvas's fans of links are open (0 closed, 1 open), moved a
frame at a time. One number for the whole canvas: only the lines in a fan
read it, so the rest isn't drawn again while they move.

### `useLinkFanStore` <sub>const</sub>

```ts
const useLinkFanStore
```

The fans' openness, and their labels' sizes.

### `FAN_TIME` <sub>const</sub>

```ts
const FAN_TIME = 320
```

How long the fans take to open or close, ms.

### `moveFans` <sub>function</sub>

```ts
function moveFans(open: boolean, animate: boolean): void
```

Open or close the fans, from wherever they are now (pressing again
midway turns them round).
- `animate`: False puts them there at once (reduced motion).

---

## src/features/canvas/linkLabel.ts

[Source](../src/features/canvas/linkLabel.ts)

### `Point` <sub>interface</sub>

```ts
interface Point {
  x: number
  y: number
}
```

A point on the canvas.

### `LABEL_GAP` <sub>const</sub>

```ts
const LABEL_GAP = 4
```

Space between a label and its line (canvas units).

### `curveOf` <sub>function</sub>

```ts
function curveOf(path: string): [Point, Point, Point, Point] | null
```

A cubic curve's four points, read from React Flow's path ("M0,0 C1,1 2,2 3,3"); null if it isn't one.

### `labelSpot` <sub>function</sub>

```ts
function labelSpot(curve: readonly [Point, Point, Point, Point], size: { w: number; h: number }): Point
```

The centre of a label of this size, clear of the curve. It starts at the
line's middle and moves straight out from it until no part of the line runs
through the label.

---

## src/features/canvas/linkPairStore.ts

[Source](../src/features/canvas/linkPairStore.ts)

The small list beside a line on the canvas: which two cards it's about, and where it is.

### `PairLine` <sub>interface</sub>

```ts
interface PairLine {
  from: Id
  to: Id
  line: Id
}
```

Two linked cards and the line drawn for them.

### `OpenPair` <sub>interface</sub>

```ts
interface OpenPair {
  from: Id
  to: Id
  /** Their line, selected on the canvas while the list is open. */
  line?: Id
  /** Other pairs whose lines run through the same spot. */
  also?: PairLine[]
  /** Where on the screen it was asked for. */
  x: number
  y: number
  /** Straight to saying what else links them (a line was just drawn between linked cards). */
  adding?: boolean
  /** Straight to saying how this link changes later. */
  changing?: Id
  /** The points that line was drawn between. */
  sides?: Pick<Relationship, 'fromSide' | 'toSide'>
}
```

The two cards whose links are being shown.

### `useLinkPairStore` <sub>const</sub>

```ts
const useLinkPairStore
```

The pair shown beside its line, if any.

---

## src/features/canvas/linkRoute.ts

[Source](../src/features/canvas/linkRoute.ts)

Links that go around cards. A line drawn straight between two cards in a
row runs behind the ones in between, and looks joined to them. When that
happens the line bends: arched out from its own course, or, where the
writer didn't pick its points, over (or under, or beside) the row from one
card's top to the other's. A line with nothing in its way is left alone. Pure.

### `STRAY` <sub>const</sub>

```ts
const STRAY = 260
```

The furthest a line ever strays from its two cards: what's beyond can't be in its way.

### `routeAround` <sub>function</sub>

```ts
function routeAround(straight: Curve, cards: readonly Box[], ends?: readonly [Box, Box], label: Size = { w: 0, h: 0 }): Curve
```

The course a link takes.
- `straight`: Its line as drawn with nothing in the way.
- `cards`: The other cards near it.
- `ends`: Its own two cards, when it may leave them from any side (left out when the writer chose the points).
- `label`: Its label's size, kept off the cards too where there's a choice.

---

## src/features/canvas/linkStyle.ts

[Source](../src/features/canvas/linkStyle.ts)

How a kind of link is drawn: its tint and line as CSS custom properties
(`--link-color`, `--link-dash`, `--link-width`, `--link-cap`), set on the
line itself. The canvas CSS and each skin draw with them, so a skin can
restyle links (glow, thinner lines) without losing the kinds apart.

### `linkColorCss` <sub>function</sub>

```ts
function linkColorCss(color: LinkColor | null): string
```

A link's color as CSS: a tint's token, a picked color as it is, or the accent a plain link is drawn in.

### `linkStyleVars` <sub>function</sub>

```ts
function linkStyleVars(info: Pick<LinkKindInfo, 'color' | 'line'>): Record<string, string>
```

The custom properties that draw a kind of link (a plain link sets only its line).

---

## src/features/canvas/litEdges.ts

[Source](../src/features/canvas/litEdges.ts)

### `litEdges` <sub>function</sub>

```ts
function litEdges(edges: Edge[], pair: LitPair | null): Edge[]
```

The lines with one pair's lit: brighter than the rest, and never dimmed by the canvas's focus.

---

## src/features/canvas/litPairStore.ts

[Source](../src/features/canvas/litPairStore.ts)

The two cards whose line is lit on the canvas while the pointer is on their row in an entry's links.

### `LitPair` <sub>type</sub>

```ts
type LitPair = readonly [Id, Id]
```

Two linked cards, either way round.

### `useLitPairStore` <sub>const</sub>

```ts
const useLitPairStore
```

The pair lit now, if any.

---

## src/features/canvas/nodeSync.ts

[Source](../src/features/canvas/nodeSync.ts)

Handing rebuilt nodes to React Flow without making it measure them again.

The canvas rebuilds its nodes from the project on every change, so typing a
name in the inspector rebuilds them on every keystroke. A node object React
Flow hasn't seen arrives without a size, and React Flow hides it until it has
measured it: every card blinked out for a frame per keystroke (and on
Selene, whose canvas is a clear window onto the sky, the moon showed through
where they'd been). Carrying each card's last size (and selection) over
keeps it on screen; React Flow keeps its link points when a size comes with
the node. Cards whose own content changed are listed so their points can be
measured again (a renamed card may have grown).

### `carryOver` <sub>function</sub>

```ts
function carryOver(current: CanvasNode[], rebuilt: CanvasNode[]): { nodes: CanvasNode[]; changed: string[] }
```

The rebuilt nodes, each keeping its previous size and selection.
- **Returns:** The nodes to set, and the ids of cards whose content changed.

---

## src/features/canvas/panelPlace.ts

[Source](../src/features/canvas/panelPlace.ts)

Where the entry panel is over the canvas: beside the card it was opened from, or at the canvas's right side.

### `PanelPlace` <sub>interface</sub>

```ts
interface PanelPlace {
  side: 'left' | 'right'
  x: number
  y: number
}
```

A place within the canvas, in px from its near edges: `x` from the left on a card's right side, from the right on its left.

### `usePanelPlace` <sub>const</sub>

```ts
const usePanelPlace = create<{ place: PanelPlace | null }>()(() => ({ place: null }))
```

The entry panel's place; null at the canvas's right side, where jumping to a card and going back leave it.

---

## src/features/canvas/regionMaps.ts

[Source](../src/features/canvas/regionMaps.ts)

Map mode: a region with a map as its background, cards placed over it.
The map is kept whole (no framing), made no larger than `MAP_MAX_SIDE`,
stored with the project's other images, and the region takes its
proportions (resizing keeps them).

### `MAP_MAX_SIDE` <sub>const</sub>

```ts
const MAP_MAX_SIDE = 2400
```

Longest side a map is kept at (pixels): sharp enough zoomed in, small enough to save quickly.

### `mapRegionSize` <sub>function</sub>

```ts
function mapRegionSize(size: { w: number; h: number }, imgW: number, imgH: number): { w: number; h: number }
```

A region's size for a map of `imgW` x `imgH`: its width kept, its height
from the map's proportions, then made larger if that's below the smallest
region (never smaller, never distorted).

### `chooseRegionMap` <sub>function</sub>

```ts
async function chooseRegionMap(regionId: Id): Promise<void>
```

Ask for an image file and make it the region's map.

### `regionMapFromFile` <sub>function</sub>

```ts
async function regionMapFromFile(regionId: Id, file: File): Promise<void>
```

Make an image file (dropped or pasted) the region's map. Says so if it isn't an image.

### `regionMapMenu` <sub>function</sub>

```ts
function regionMapMenu(region: CanvasRegion): MenuEntry[]
```

Menu entries for a region's map: add (or change), how strongly it shows, remove.

---

## src/features/canvas/regions.ts

[Source](../src/features/canvas/regions.ts)

Regions: named, tinted areas behind cards ("Act One", "The Capital",
"Loose threads"). Membership is by place, never stored: a card belongs to a
region while its centre is inside it, so moving a card in or out is just
dragging it. Dragging a region by its label carries what's inside along.

### `Box` <sub>interface</sub>

```ts
interface Box {
  x: number
  y: number
  w: number
  h: number
}
```

A rectangle in canvas units.

### `REGION_COLORS` <sub>const</sub>

```ts
const REGION_COLORS: readonly { id: RegionColor; label: string; token: string }[]
```

The tints a region can take, in menu order, with the token each borrows.

### `REGION_MIN` <sub>const</sub>

```ts
const REGION_MIN = { w: 200, h: 120 }
```

The smallest region (canvas units).

### `REGION_DEFAULT` <sub>const</sub>

```ts
const REGION_DEFAULT = { w: 480, h: 320 }
```

A new region's size when made from the menu.

### `regionAround` <sub>function</sub>

```ts
function regionAround(cards: Box[]): Box
```

A region that holds these cards with room to spare (its label sits above them).

### `membersOf` <sub>function</sub>

```ts
function membersOf(region: Box, cards: (Box & { id: Id })[]): Id[]
```

The cards whose centres are inside `region`: what moves with it.

---

## src/features/canvas/reveal.ts

[Source](../src/features/canvas/reveal.ts)

### `Area` <sub>interface</sub>

```ts
interface Area {
  x: number
  y: number
  w: number
  h: number
}
```

A rectangle in window pixels.

### `revealShift` <sub>function</sub>

```ts
function revealShift(card: Area, canvas: Area, panel: Area | null): { dx: number; dy: number }
```

How far to slide the canvas so a card can be seen: not at all when it
already can be; otherwise just far enough to bring it inside the canvas and
out from under the panel (to its left, else its right, or below a short
panel where there's no room beside it).

### `besidePanel` <sub>function</sub>

```ts
function besidePanel(canvas: Area, panel: Area | null): number
```

How much of the canvas's right side to keep free when framing a card, so it
ends up clear of the panel. Nothing without a panel, nor when too little
would be left to show a card in.

---

## src/features/canvas/savedViews.ts

[Source](../src/features/canvas/savedViews.ts)

Saved canvas views: a named place to look (a point and a zoom) plus which
kinds of card and link are shown there, and whether it's the Storyline
layout. Kept in the project (`Project.views`), so they travel with the
book. Pure list editing here; the canvas applies them.

### `viewNameProblem` <sub>function</sub>

```ts
function viewNameProblem(project: Pick<Project, 'views'>, name: string, own?: string): string | null
```

Why a view's name can't be used, or null: it needs one, new among the book's views (ignoring case).

### `ViewState` <sub>type</sub>

```ts
type ViewState = Omit<SavedView, 'id' | 'name'>
```

What a view holds, apart from its id and name.

### `newView` <sub>function</sub>

```ts
function newView(name: string, state: ViewState): SavedView
```

A new view of what's showing now.

### `addView` <sub>function</sub>

```ts
function addView(project: Project, view: SavedView): Project
```

The project with a view added at the end.

### `renameView` <sub>function</sub>

```ts
function renameView(project: Project, id: string, name: string): Project
```

The project with a view renamed.

### `updateView` <sub>function</sub>

```ts
function updateView(project: Project, id: string, state: ViewState): Project
```

The project with a view set to what's showing now (its name kept).

### `removeView` <sub>function</sub>

```ts
function removeView(project: Project, id: string): Project
```

The project without a view.

### `showsAsView` <sub>function</sub>

```ts
function showsAsView(view: SavedView, state: Omit<ViewState, 'center'>): boolean
```

Whether what's showing now still matches a view's filter and layout (the
camera may have moved: a view is a place to start from, not a lock).

---

## src/features/canvas/snapping.ts

[Source](../src/features/canvas/snapping.ts)

Snapping: while a card is dragged, its centre or an edge catches on another
card's. Centres win over edges: link points sit halfway along each side, so
two cards whose centres line up are joined by a perfectly straight line,
whatever their sizes. Pure; useSnapping.ts runs it during a drag.

### `SNAP_REACH` <sub>const</sub>

```ts
const SNAP_REACH = 8
```

How close (screen pixels) a card comes before it catches.

### `SnapGuide` <sub>interface</sub>

```ts
interface SnapGuide {
  /** `x`: an upright line at that x. `y`: a level line at that y. */
  axis: 'x' | 'y'
  /** Where the line is, across its axis. */
  at: number
  /** Where it starts and ends: far enough to touch every card on it. */
  from: number
  to: number
}
```

A line showing what a dragged card has lined up with.

### `Snap` <sub>interface</sub>

```ts
interface Snap {
  dx: number
  dy: number
  guides: SnapGuide[]
}
```

How far to nudge what's being dragged, and the lines to show.

### `snapBox` <sub>function</sub>

```ts
function snapBox(box: Box, others: Box[], reach: number): Snap
```

Line a dragged box up with the others.

- `box`: Where the drag has it now (several cards: the box around them).
- `others`: The cards it can line up with.
- `reach`: How close counts, in canvas units.

### `boxAround` <sub>function</sub>

```ts
function boxAround(boxes: Box[]): Box
```

The box around several boxes.

---

## src/features/canvas/spotNextTo.ts

[Source](../src/features/canvas/spotNextTo.ts)

Room for a card made from another one (a link to someone new): beside it on the canvas, clear of the rest.

### `spotNextTo` <sub>function</sub>

```ts
function spotNextTo(project: Project, id: Id): { x: number; y: number } | null
```

A free place near a card in the free layout: the nearest one that no card
covers.
- **Returns:** null when the card isn't on the canvas.

---

## src/features/canvas/startSpots.ts

[Source](../src/features/canvas/startSpots.ts)

Where cards start on the free canvas, until the writer moves them. Two
layouts: the close one, and the wide one of books arranged before it came,
whose cards stay exactly where their writers know them.

### `startsClose` <sub>function</sub>

```ts
const startsClose = (canvas: CanvasLayout): boolean => …
```

Whether cards start close together: in new books, and older ones where nothing has been placed yet.

### `withPlaced` <sub>function</sub>

```ts
function withPlaced(canvas: CanvasLayout, positions: Record<Id, Spot>): CanvasLayout
```

A canvas with cards put somewhere. The first one placed settles which
layout the others keep, so they don't move when it does.

### `chapterStart` <sub>function</sub>

```ts
function chapterStart(canvas: CanvasLayout, index: number, count: number): Spot
```

Chapters in rows, in story order. The last row sits just over the codex and
earlier ones above it, so a growing book never runs into the entries
underneath.

### `entryStarts` <sub>function</sub>

```ts
function entryStarts(project: Project): Record<Id, Spot>
```

Entries under the chapters, each kind in rows of its own. Close, a row is
begun at the bottom when a kind needs one, so a new entry never moves the
others.

### `noteStart` <sub>function</sub>

```ts
function noteStart(project: Project, index: number): Spot
```

Notes nobody placed (the companion's, a wrap-up's): close, down the right side; wide, a row at the bottom.

---

## src/features/canvas/storyMap.ts

[Source](../src/features/canvas/storyMap.ts)

The canvas as a map of the story: who and what appears in which chapter
(from mentions in the prose, never drawn by hand), the organized layout
(chapters along a spine in story order, each entry under the chapter it
appears in most), and the rings of relevance around a card in focus.
Pure, so it's tested without a canvas.

### `Appearances` <sub>interface</sub>

```ts
interface Appearances {
  /** Entries mentioned in each chapter, most mentioned first. */
  byChapter: Record<Id, Id[]>
  /** Chapters each entry is mentioned in, in story order. */
  byEntry: Record<Id, Id[]>
  /** Mentions of an entry in a chapter: `counts[entryId][chapterId]` (at least 1 for whoever it's seen through). */
  counts: Record<Id, Record<Id, number>>
}
```

Who appears where.

### `findAppearances` <sub>function</sub>

```ts
function findAppearances(project: Project): Appearances
```

Find every codex entry's mentions (name and aliases, whole words) in every
chapter, and whoever each chapter is seen through. An edit that changes nothing here (most don't) gets the very same
object as before it, so what's drawn from it isn't drawn again.

### `SPINE` <sub>const</sub>

```ts
const SPINE = { column: 280, entryTop: 190, entryRow: 76, wrapAfter: 7 } as const
```

Spacing of the organized layout, in canvas units.

### `organizedPositions` <sub>function</sub>

```ts
function organizedPositions(project: Project, apps: Appearances, nudges: Record<Id, { x: number; y: number }> = {}): Record<Id, { x: number; y: number }>
```

Where everything goes when the canvas is organized by chapter: chapters
left to right in story order along the spine; each entry under the chapter
it's mentioned in most (the earliest on a tie), people first, then places,
things, factions, lore; entries no chapter mentions yet in their own column
after the last chapter. `nudges` are the writer's adjustments to entries in
this layout (kept apart from the free layout), and win.

### `FocusRings` <sub>interface</sub>

```ts
interface FocusRings {
  /** The card in focus and what it touches directly. */
  primary: Set<Id>
  /** One step further: shown softer. */
  secondary: Set<Id>
}
```

The rings of relevance around a card in focus. Everything else dims.

### `focusRings` <sub>function</sub>

```ts
function focusRings(focusId: Id, project: Project, apps: Appearances): FocusRings
```

What lights up when a card is in focus.
- A chapter: itself and everyone and everything in it; softer, what those
  entries are linked to.
- An entry: itself, the chapters it's in and what it's linked to; softer,
  the others who share those chapters with it.

---

## src/features/canvas/tidy.ts

[Source](../src/features/canvas/tidy.ts)

Tidying a selection of cards: line them up, align their edges or centres,
spread them out evenly, or lay them out in a grid. Pure: takes where the
cards are and how big, returns where they go. Cards keep their order (left
to right for rows, top to bottom for columns, reading order for grids), so
tidying never shuffles what the writer arranged.

### `TidyAction` <sub>type</sub>

```ts
type TidyAction =
  | 'row'
  | 'column'
  | 'grid'
  | 'align-left'
  | 'align-top'
  | 'align-center-x'
  | 'align-center-y'
  | 'spread-x'
  | 'spread-y'
```

The ways to tidy a selection.

### `TIDY_GAP` <sub>const</sub>

```ts
const TIDY_GAP = 24
```

Space between cards laid out in a row, column or grid (canvas units).

### `tidy` <sub>function</sub>

```ts
function tidy(cards: Card[], action: TidyAction): Positions
```

Where each card goes. Fewer than two cards: nothing to tidy.

---

## src/features/canvas/treeLayout.ts

[Source](../src/features/canvas/treeLayout.ts)

Family trees and org charts: the cards linked to one card, laid out in
rows below it. Pure: takes the cards (where they are, how big) and the
links, returns where they go.

Links have no direction on the canvas, so the card the tree starts from is
the top (the eldest, the leader) and every counted link leads a row down
from whichever card reached it first, except links between equals
(married, sister, colleague), which keep the two side by side in one row.
Which links count is read from their labels:

- **Family tree**: family words ("mother", "son of", "married",
  "half-sister", "great-grandfather"); failing those, Family links (a row
  down) and Romance links (side by side). Other unlabelled links don't count.
- **Org chart**: words of rank and service ("leads", "serves", "member",
  "captain", "apprentice"), plus unlabelled links that touch a faction (a
  faction's members, linked without a word).

Anything else (rivals, friends, places) is left where it is.

### `TreeMode` <sub>type</sub>

```ts
type TreeMode = 'family' | 'org'
```

Which tree to lay out.

### `TreeRole` <sub>type</sub>

```ts
type TreeRole = 'down' | 'peer' | null
```

What a link means to the tree: a row down, side by side in one row, or nothing.

### `TreeCard` <sub>interface</sub>

```ts
interface TreeCard {
  id: Id
  x: number
  y: number
  w: number
  h: number
  /** A faction's card (an org chart counts its unlabelled links). */
  faction?: boolean
}
```

A card the tree can use: where it is and how big.

### `TreeLink` <sub>interface</sub>

```ts
interface TreeLink {
  from: Id
  to: Id
  label: string
  /** Its kind, if it has one: a family link counts in a family tree whatever its label. */
  kind?: LinkKind
}
```

A link between two cards.

### `TREE_ROW_GAP` <sub>const</sub>

```ts
const TREE_ROW_GAP = 80
```

Space between rows (canvas units).

### `TREE_BRANCH_GAP` <sub>const</sub>

```ts
const TREE_BRANCH_GAP = 56
```

Space between neighbouring branches.

### `TREE_PEER_GAP` <sub>const</sub>

```ts
const TREE_PEER_GAP = 64
```

Space between equals side by side (room for their link's label).

### `treeRole` <sub>function</sub>

```ts
function treeRole(label: string, mode: TreeMode, touchesFaction = false, kind?: LinkKind): TreeRole
```

What a link means to a tree, from its label (the first word that says),
else its kind: in a family tree a family link leads a row down and a
romance keeps the two side by side.
- `touchesFaction`: One end is a faction: in an org chart, an unlabelled link to it counts.

### `treeLayout` <sub>function</sub>

```ts
function treeLayout(rootId: Id, cards: TreeCard[], links: TreeLink[], mode: TreeMode): Record<Id, { x: number; y: number }>
```

Where each card of the tree starting at `rootId` goes: the root stays where
it is, the rest in rows below it, each branch centred under the cards it
comes from. Within a row, cards keep their left-to-right order.
- **Returns:** Positions for the cards in the tree (the root included), or nothing when no other card is linked.

---

## src/features/canvas/useCameraKeys.ts

[Source](../src/features/canvas/useCameraKeys.ts)

### `MIN_ZOOM` <sub>const</sub>

```ts
const MIN_ZOOM = 0.05
```

How far out the canvas zooms: far enough for Fit to show a long book in Storyline, on one line.

### `useCameraKeys` <sub>function</sub>

```ts
function useCameraKeys(flow: ReactFlowInstance<never, never> | Pick<ReactFlowInstance, 'getViewport' | 'setViewport'>)
```

Hold W A S D or the arrow keys to glide around the canvas, Shift to go
faster, Q and E to zoom (see cameraKeys.ts). Off when the preference
`canvasKeys` is, and never while typing or with a menu or dialog open.
Movement runs per animation frame while a key is held, so it's smooth and
the same speed at any frame rate. On a focused card the arrows move the
camera too, unless the card is selected: then they move the card (see
WorkspaceCanvas's onKeyUp, which saves it).

---

## src/features/canvas/useRevealCard.ts

[Source](../src/features/canvas/useRevealCard.ts)

### `useRevealCard` <sub>function</sub>

```ts
function useRevealCard(): (id: Id, stay?: boolean) => void
```

Open an entry's panel beside its card. A panel that's open and leaves the
card in sight stays where it is, and so does one a link was followed in
(`stay`). Where the card would be covered or is off the edge, the canvas
slides just enough to show it.

To be called where a card is opened from the canvas or from another's panel,
rather than whenever an entry shows: going back to a place restores its own
view, and jumping to a card frames it (see `framing`).

### `framing` <sub>function</sub>

```ts
function framing(): Pick<FitViewOptions, 'padding'>
```

How to frame a card that's been jumped to: with its panel at the canvas's right side, in the part that leaves clear.

---

## src/features/canvas/useSnapping.ts

[Source](../src/features/canvas/useSnapping.ts)

### `Snapping` <sub>interface</sub>

```ts
interface Snapping {
  /** The lines to show now. */
  guides: SnapGuide[]
  /** A drag began. `carried` are cards that follow it without being dragged themselves (a region's). */
  start: (carried?: Iterable<string>) => void
  /** React Flow's changes, with what's being dragged nudged into line. */
  adjust: (changes: NodeChangeset<CanvasNode>) => NodeChangeset<CanvasNode>
  /** The nudge right now: React Flow's drag events give the place without it. */
  nudge: () => { x: number; y: number }
  /** The drag ended: hide the lines and forget it. @returns the last nudge. */
  stop: () => { x: number; y: number }
}
```

Snapping for one canvas (see `useSnapping`).

### `useSnapping` <sub>function</sub>

```ts
function useSnapping(flow: ReactFlowInstance<CanvasNode>, on: boolean, boxOf: (n: CanvasNode) => Box): Snapping
```

Lines cards up as they're dragged (see snapping.ts). Cards line up with the
cards in view, and regions with regions. What's dragged and what it can line
up with are worked out once, on the drag's first move.

- `on`: Whether the writer has snapping turned on.
- `boxOf`: Where a node sits and how big it's drawn.

---

## src/features/codex/CardTabs.tsx

[Source](../src/features/codex/CardTabs.tsx)

### `CardTabs` <sub>component</sub>

```ts
function CardTabs()
```

The folded cards (see FloatingCards) as tabs along the top of the workspace:
they float over a canvas, and a page makes room for them inside its frame.
Click one to open its card; drag it, or Shift+arrow with it focused, to
change its place.

---

## src/features/codex/ChapterStrip.tsx

[Source](../src/features/codex/ChapterStrip.tsx)

### `ChapterStrip` <sub>component</sub>

```ts
function ChapterStrip({ entry, view }: { entry: CodexEntry; view: ChapterPick })
```

Where an entry is in the book, as a strip: a bar for each chapter, taller
the more it's named there, with a dot under chapters where one of its
details changes. Click, drag or use the arrow keys to look at a chapter: it
says how often it's named there and how it first comes in, and the details
below read as they stand at that point. Every chapter it's in can be listed
underneath.

Shows a line of text instead until the entry is in the story.

---

## src/features/codex/CodexInspector.tsx

[Source](../src/features/codex/CodexInspector.tsx)

### `CodexInspector` <sub>component</sub>

```ts
function CodexInspector()
```

The canvas's side panel for the selected entry: its full dossier
(EntryDossier), as tall as what's in it. Following a link shows that entry
here instead, with a way back. "Pop out" pins it as a floating card that
stays open in every view, and closes the panel. It opens beside the card it
was opened from (useRevealCard), and its edge away from the card, its bottom and the
corner between them resize it.

---

## src/features/codex/CodexPanel.tsx

[Source](../src/features/codex/CodexPanel.tsx)

### `CodexPanel` <sub>component</sub>

```ts
function CodexPanel()
```

The codex, shown in place of the chapters: everyone and everything in the
book, under their kinds. Click one to open it: at its card on the canvas,
or as a floating card over any other view. Whoever is open is marked, so
the list and the canvas keep in step.

---

## src/features/codex/DossierDetails.tsx

[Source](../src/features/codex/DossierDetails.tsx)

### `DossierDetails` <sub>component</sub>

```ts
function DossierDetails({ entry, view }: { entry: CodexEntry; view: ChapterPick })
```

An entry's details, as they stand at the chapter picked on the strip above:
a name and a value to a row. Enter goes from one value to the next, and from
the last to a new detail, so a character can be filled in without the mouse.

A detail can change from a chapter on (its name's menu, or the tag on the
value being typed when a chapter has been picked). Editing it where a change
holds edits that change; under the value is the chapter it holds since.

---

## src/features/codex/DossierFold.tsx

[Source](../src/features/codex/DossierFold.tsx)

### `DossierFold` <sub>component</sub>

```ts
function DossierFold({ label, says, pref, children }: { label: string; says?: ReactNode; pref: 'cardDetails' | 'cardResearch'; children: ReactNode })
```

A part of an entry's card that folds away under its heading. Whether it's
open is remembered for every card, so what's opened on one is open on the
next.

---

## src/features/codex/DossierLinks.tsx

[Source](../src/features/codex/DossierLinks.tsx)

### `DossierLinks` <sub>component</sub>

```ts
function DossierLinks({ entry, asOf, onOpenEntry }: { entry: CodexEntry; asOf: Id | null; onOpenEntry: (id: Id) => void })
```

An entry's links: one portrait (or row, or tile) for each person, place or chapter it's
linked with, saying its top link and how many more there are. One opens
into the two of them: every link fanned out, and where they meet in the
story (PairView). "+ Link to…" searches every entry and chapter, makes the
entry when there's nobody by that name yet, and goes on to ask what links
them. In your own order, a row or tile can be picked up and put somewhere
else (useTieDrag). Links that change over the story read as they stand at `asOf`.

---

## src/features/codex/EntryArt.tsx

[Source](../src/features/codex/EntryArt.tsx)

### `ArtSlice` <sub>component</sub>

```ts
function ArtSlice({ entry, className = '' }: { entry: CodexEntry; className?: string })
```

An entry's art, cut to whatever box it's in. Just the picture: say who it is beside it.

### `EntryArt` <sub>component</sub>

```ts
function EntryArt({ entry }: { entry: CodexEntry })
```

The art across the top of an entry's panel. While it's being moved (from
its menu, or just after it's added), drag it or use the arrow keys to
choose the slice that shows; Enter, Escape or Done keeps it.

---

## src/features/codex/EntryDossier.tsx

[Source](../src/features/codex/EntryDossier.tsx)

### `EntryDossier` <sub>component</sub>

```ts
function EntryDossier({ entryId, ...rest }: EntryDossierProps)
```

An entry's dossier: who or what it is, at a glance. A top shaped for its
kind (a portrait, a wide view, a framed object), which scrolls away; its
name, kind and other names, which stay put; then the same for every kind:
the summary in the manuscript's face, where it is in the book chapter by
chapter, its links, its details as they stand at the chapter picked and the
research attached to it, those two folded away; and a foot with the companion.

One component, two layouts: `full` in the canvas panel, `compact` in a
floating card. Everything edits in place, and every edit is undoable.

---

## src/features/codex/EntryMenu.tsx

[Source](../src/features/codex/EntryMenu.tsx)

### `EntryMenuButton` <sub>component</sub>

```ts
function EntryMenuButton({ entryId }: { entryId: Id })
```

The ⋯ button at the top of an entry's panel or floating card.

---

## src/features/codex/FloatingCards.tsx

[Source](../src/features/codex/FloatingCards.tsx)

### `FloatingCards` <sub>component</sub>

```ts
function FloatingCards()
```

Every open pinned card, floating over the app (see pinnedCards.ts); folded
ones are tabs above the workspace (CardTabs). Mounted once in the shell, so cards
stay open across canvas, writing, outline and timeline; the shell leaves it
out in focus mode.

---

## src/features/codex/LinkAdd.tsx

[Source](../src/features/codex/LinkAdd.tsx)

### `LinkAdd` <sub>component</sub>

```ts
function LinkAdd({ from, to, unsaid, sides, onClose }: LinkAddProps)
```

Say what links two cards, right where their links are: words, a kind, Enter.
It stays open for the next one, so several go in a row; Escape (or Enter
with nothing typed) is done.

---

## src/features/codex/LinkChange.tsx

[Source](../src/features/codex/LinkChange.tsx)

### `LinkChange` <sub>component</sub>

```ts
function LinkChange({ link, onClose }: { link: Id; onClose: () => void })
```

Say how a link changes: from which chapter, and what it is from then on.
It starts at the chapter being looked at, with the kind the link has there.
Once added, that chapter is shown, so the change is there to see.

---

## src/features/codex/LinkSteps.tsx

[Source](../src/features/codex/LinkSteps.tsx)

### `LinkSteps` <sub>component</sub>

```ts
function LinkSteps({ rel, project, asOf }: { rel: Relationship; project: Project; asOf: Id | null })
```

How a link changes over the book: a bar across its chapters in each
stage's color, and the stages underneath. Clicking either looks at that
chapter, on the canvas too. Nothing for a link that never changes.

---

## src/features/codex/PairNote.tsx

[Source](../src/features/codex/PairNote.tsx)

### `PairNote` <sub>component</sub>

```ts
function PairNote({ from, to, names }: { from: Id; to: Id; names: string })
```

The writer's note on two linked cards: what's between them, beyond a link's few words. Edited in place, kept for the pair whichever way it's looked at.

---

## src/features/codex/PairView.tsx

[Source](../src/features/codex/PairView.tsx)

### `LinkForm` <sub>interface</sub>

```ts
interface LinkForm {
  unsaid?: Id
  change?: Id
}
```

The form open under a pair's links: another link (`unsaid` is one just made, waiting for words), or how the link `change` changes later.

### `PairView` <sub>component</sub>

```ts
function PairView({ entry, other, tie, project, apps, asOf, adding, onAdd, onGo }: PairViewProps)
```

An entry and somebody it's linked with: both faces with every link fanned
out between them (click one for its label, kind, color and the rest), who
the other is, how a link changes over the story, the writer's note on the two of them, and the chapters they
share with the line where they meet.

---

## src/features/codex/addFromSelection.tsx

[Source](../src/features/codex/addFromSelection.tsx)

"Add to codex" in the manuscript's right-click menu: select a name in the
prose and make it an entry, as a character, a place and so on. The manual
twin of the companion's name spotting. The new entry's card is pinned, so
its details can be filled in straight away.

---

## src/features/codex/artActions.ts

[Source](../src/features/codex/artActions.ts)

An entry's wide art, across the top of its panel: picking it, choosing
which slice of it shows, and taking it off. (Its small face is
features/canvas/cardImages.ts.) The picture is kept whole, only smaller,
so the slice can be changed any time.

### `useArtStore` <sub>const</sub>

```ts
const useArtStore
```

Whose art is being moved to choose its slice, if anyone's.

### `artAt` <sub>function</sub>

```ts
function artAt(entry: Pick<CodexEntry, 'artAt'>): number
```

Where an entry's slice is: 0 is the art's top (or left), 100 its bottom (or right).

### `chooseArt` <sub>function</sub>

```ts
async function chooseArt(entryId: Id): Promise<void>
```

Ask for a picture for the top of an entry's panel.

### `artFromFile` <sub>function</sub>

```ts
async function artFromFile(entryId: Id, file: File): Promise<void>
```

Use a dropped image file as an entry's art. Says so if it isn't an image.

### `artMenu` <sub>function</sub>

```ts
function artMenu(entryId: Id): MenuEntry[]
```

Menu entries for an entry's art.

---

## src/features/codex/clicked.ts

[Source](../src/features/codex/clicked.ts)

What was clicked last, and the room there is for a card: so a floating card
opens beside the name, face or button it was asked for from, and never over
the companion. Read from the page; the placing itself is in pinnedCards.ts.

### `watchClicks` <sub>function</sub>

```ts
function watchClicks(): () => void
```

Keep track of what's clicked. Returns a function that stops.

### `lastClicked` <sub>function</sub>

```ts
const lastClicked = (): Rect | null => …
```

Where the last click was, if it was just now.

### `cardRoom` <sub>function</sub>

```ts
function cardRoom(): Rect
```

Where a new card may go: over the workspace, else anywhere left of the companion, else the whole window.

---

## src/features/codex/codexList.ts

[Source](../src/features/codex/codexList.ts)

What the codex panel lists: the book's entries under their kinds, narrowed by what's looked for. Pure.

### `CodexGroup` <sub>interface</sub>

```ts
interface CodexGroup {
  kind: KindInfo
  entries: CodexEntry[]
}
```

A kind and its entries, as the panel lists them.

### `codexGroups` <sub>function</sub>

```ts
function codexGroups(project: Pick<Project, 'codex' | 'kinds'>, query = ''): CodexGroup[]
```

The codex, by kind in menu order and by name within each (unnamed ones
last). With something looked for, only what has it, names before details.
Kinds with nothing to show are left out.

---

## src/features/codex/codexPanelStore.ts

[Source](../src/features/codex/codexPanelStore.ts)

### `useCodexPanelStore` <sub>const</sub>

```ts
const useCodexPanelStore
```

Codex panel state: open or closed, what's looked for, and which kinds are folded.

---

## src/features/codex/dossier.ts

[Source](../src/features/codex/dossier.ts)

What an entry's dossier shows beyond its own fields: where it appears in
the book, and which details are worth suggesting for it. Pure, so the
canvas panel and the floating cards share one tested source.

### `suggestedFields` <sub>function</sub>

```ts
function suggestedFields(project: Pick<Project, 'kinds'>, entry: CodexEntry): string[]
```

The details worth having for an entry's kind (see `BUILTIN_KINDS`, or the
writer's own kind) that it doesn't have yet, offered as one-click adds
(never forced).

### `DetailIdeas` <sub>interface</sub>

```ts
interface DetailIdeas {
  /** The kind's usual details it doesn't have yet. */
  usual: string[]
  /** Ones the writer has given other entries of the kind, most used first. */
  elsewhere: string[]
  /** The detail typed, when the entry has it already. */
  existing: string | null
  /** The name typed, when it's none of the above: a new one. */
  fresh: string | null
}
```

Names for a new detail, as its name is typed.

### `detailIdeas` <sub>function</sub>

```ts
function detailIdeas(project: Pick<Project, 'kinds' | 'codex'>, entry: CodexEntry, query: string): DetailIdeas
```

What to offer while a detail's name is typed: names whose words start that
way (not ones that merely hold it, so a name of the writer's own is seldom
outranked), and the name itself.

### `Appearance` <sub>interface</sub>

```ts
interface Appearance {
  chapterId: Id
  /** Position in the book (0-based). */
  index: number
  title: string
  /** How many times it's mentioned there. */
  count: number
  /** The name or alias as first written there (what to search for to jump to it). */
  firstName: string
  /** The sentence it first appears in, trimmed to a line. */
  firstLine: string
}
```

One chapter an entry appears in.

### `nameFinder` <sub>function</sub>

```ts
function nameFinder(entry: Pick<CodexEntry, 'name' | 'aliases'>, flags = 'iu'): RegExp | null
```

Finds an entry's names in prose, whole words only, the longest first; null without any.

### `appearancesOf` <sub>function</sub>

```ts
function appearancesOf(entry: CodexEntry, project: Project, apps: Appearances): Appearance[]
```

Every chapter `entry` appears in, in book order, with how often and its first line there.

### `factsAtAGlance` <sub>function</sub>

```ts
function factsAtAGlance(fields: Record<string, string>, most = 3): { name: string; value: string }[]
```

The first few short details, for the line at a glance while the rest are folded away.

### `CardTop` <sub>type</sub>

```ts
type CardTop = 'portrait' | 'object' | 'view'
```

The shape of a card's top: a portrait for somebody, a framed object for a thing, a wide view for a place and everything else.

### `topOf` <sub>function</sub>

```ts
const topOf = (kind: string): CardTop => …
```

Which top a kind of entry has.

---

## src/features/codex/entryActions.ts

[Source](../src/features/codex/entryActions.ts)

What's done to an entry from more than one place (its panel, its floating card, its card on the canvas).

### `patchEntry` <sub>function</sub>

```ts
function patchEntry(id: Id, patch: Partial<CodexEntry>): void
```

Change an entry, starting from its latest version (it may have changed since what's on screen was drawn).

### `deleteEntry` <sub>function</sub>

```ts
async function deleteEntry(id: Id): Promise<void>
```

Delete an entry and its links, after asking (undo brings both back).

### `linkToNewEntry` <sub>function</sub>

```ts
function linkToNewEntry(from: Id, name: string, kind: CodexKind): Id
```

Make a new entry and link one to it, its card beside that one's on the
canvas. One step to undo.
- **Returns:** The new entry's id.

---

## src/features/codex/entryCommands.ts

[Source](../src/features/codex/entryCommands.ts)

What's in an entry's menus: its panel's ⋯, and a right-click on it in the codex.

### `entryMenu` <sub>function</sub>

```ts
function entryMenu(entry: CodexEntry): MenuEntry[]
```

The things done to an entry now and then, kept off its panel.

### `showOnCanvas` <sub>function</sub>

```ts
function showOnCanvas(id: Id): void
```

Go to an entry's card on the canvas, with its details beside it.

### `openFromCodex` <sub>function</sub>

```ts
function openFromCodex(id: Id): void
```

Open an entry from the codex: at its card on the canvas; anywhere else its card floats over what you're doing.

### `codexRowMenu` <sub>function</sub>

```ts
function codexRowMenu(entry: CodexEntry): MenuEntry[]
```

A right-click on an entry in the codex: where to open it, another of its kind, then its own menu.

### `newFromCodex` <sub>function</sub>

```ts
async function newFromCodex(kind: CodexKind): Promise<void>
```

Make an entry from the codex: on the canvas its card is added and named there; elsewhere, asks its name and opens its card.

---

## src/features/codex/facts.ts

[Source](../src/features/codex/facts.ts)

Facts that change over the story: an entry's details as they stand at a
given chapter. `fields` holds how things are at the start; each change says
a detail reads differently from a chapter on (in manuscript order), until a
later change. Changes on chapters no longer in the book, or on details the
entry no longer has, are ignored rather than lost.

In a series the story runs on through the books (`storyOrder`): a change in
book one still holds at the start of book two, and "at the start" (no
chapter) means the start of the open book.

### `StoryPlace` <sub>type</sub>

```ts
type StoryPlace = Pick<Project, 'chapterOrder'> & Partial<Pick<Project, 'id' | 'series'>>
```

What facts need of a project: its chapter order, and its series' if it's in one.

### `changesOf` <sub>function</sub>

```ts
function changesOf(entry: CodexEntry, project: StoryPlace): FactChange[]
```

An entry's changes that count, in story order (earliest chapter first).

### `changeAt` <sub>function</sub>

```ts
function changeAt(entry: CodexEntry, project: StoryPlace, field: string, chapterId: Id | null): FactChange | undefined
```

Which change a detail reads from at a chapter, or undefined when it's still as it started.

### `entryAt` <sub>function</sub>

```ts
function entryAt(entry: CodexEntry, project: StoryPlace, chapterId: Id | null): CodexEntry
```

The entry as it stands at a chapter (null: the start of the book), its details changed where the story has changed them.

### `codexAt` <sub>function</sub>

```ts
function codexAt(project: Pick<Project, 'codex'> & StoryPlace, chapterId: Id | null): CodexEntry[]
```

Every codex entry as it stands at a chapter (null: the start of the book), e.g. for what the companion is told.

### `setFactAt` <sub>function</sub>

```ts
function setFactAt(entry: CodexEntry, project: StoryPlace, field: string, chapterId: Id | null, value: string): CodexEntry
```

Set what a detail reads at a chapter (null: the start of the book). At a chapter
where the detail already changes, that change is edited; at the start,
the starting value is.

### `changeFrom` <sub>function</sub>

```ts
function changeFrom(entry: CodexEntry, project: StoryPlace, field: string, chapterId: Id): CodexEntry
```

Make a detail change from a chapter on, starting from what it reads just
before (so the writer edits rather than retypes). Already changing there:
the entry as it is.

### `removeChange` <sub>function</sub>

```ts
function removeChange(entry: CodexEntry, changeId: Id): CodexEntry
```

The entry without one change: the detail reads as it did before it again.

### `renameField` <sub>function</sub>

```ts
function renameField(entry: CodexEntry, from: string, to: string | null): CodexEntry
```

A detail renamed, its changes with it (null: removed, its changes with it).

---

## src/features/codex/linkTargets.ts

[Source](../src/features/codex/linkTargets.ts)

What an entry can be linked to, as the link field is typed in: other entries, chapters, or someone not in the codex yet. Pure.

### `LinkTarget` <sub>interface</sub>

```ts
interface LinkTarget {
  id: Id
  /** The entry's name, or the chapter's title. */
  label: string
  /** The entry; absent for a chapter. */
  entry?: CodexEntry
  /** The chapter's position in the book (0-based); absent for an entry. */
  index?: number
  /** Linked with it already: picking it adds another link beside that one. */
  linked: boolean
}
```

An entry or a chapter to link to.

### `LinkTargets` <sub>interface</sub>

```ts
interface LinkTargets {
  entries: LinkTarget[]
  chapters: LinkTarget[]
  /** The name typed, when nobody in the codex goes by it: a new entry's. */
  fresh: string | null
}
```

Everything that fits what's typed.

### `linkTargets` <sub>function</sub>

```ts
function linkTargets(project: Project, entryId: Id, query: string): LinkTargets
```

What to offer for a link from an entry. Entries are found by any of their
names, chapters by title or number. With nothing typed yet it's everything
that isn't linked already.

---

## src/features/codex/linkTime.ts

[Source](../src/features/codex/linkTime.ts)

Links over the story, in words: when a stage starts, what's told to the companion, what a character knows. Pure.

### `sinceWords` <sub>function</sub>

```ts
function sinceWords(project: Pick<Project, 'id' | 'chapterOrder' | 'chapters' | 'series'>, stage: LinkStage): string
```

When a stage of a link starts: "from the start", "from ch. 12", or with its book's name in another book of the series.

### `stageWords` <sub>function</sub>

```ts
function stageWords(project: Project, stage: LinkStage): string
```

What a stage says, never empty: "plain link" when it has no words or kind.

### `wordsSoFar` <sub>function</sub>

```ts
function wordsSoFar(project: Project, rel: Relationship, chapterId: Id | null): string
```

What a link says at a chapter, with what it was just before, never what comes later: "allies (before that: rivals)".

### `ToldLink` <sub>interface</sub>

```ts
interface ToldLink {
  from: Id
  to: Id
  says?: string
  note?: string
}
```

A link between two entries, for the companion: what it says at this point, and the writer's note on the two.

### `linksTold` <sub>function</sub>

```ts
function linksTold(project: Project, chapterId: Id | null): ToldLink[]
```

Every link as the companion is told it while a chapter is being written.

---

## src/features/codex/otherCard.ts

[Source](../src/features/codex/otherCard.ts)

### `Other` <sub>interface</sub>

```ts
interface Other {
  id: Id
  /** What it goes by. */
  name: string
  entry?: CodexEntry
  /** A chapter's place in the book, from 1; 0 for anything else. */
  number: number
  /** Who or what it is, in its own words: an entry's summary, a chapter's synopsis. */
  about: string
}
```

The card at the other end of a link: an entry, a chapter or a note.

### `otherOf` <sub>function</sub>

```ts
function otherOf(project: Project, id: Id): Other | null
```

Look up the card at the other end of a link; null when it's gone.

---

## src/features/codex/otherNames.ts

[Source](../src/features/codex/otherNames.ts)

### `namesToText` <sub>function</sub>

```ts
function namesToText(names: string[]): string
```

The names as a line to edit.

### `textToNames` <sub>function</sub>

```ts
function textToNames(text: string): string[]
```

The names in an edited line, without blanks or repeats.

---

## src/features/codex/pinnedCards.ts

[Source](../src/features/codex/pinnedCards.ts)

Floating cards: entry dossiers pinned over the app, to keep a character or
place in view while you write or arrange (Voss and Mira side by side while
writing their scene). Themed panels, not OS windows. They stay open across
every view, collapse to a tab, and are remembered per project (localStorage
`inkwell:pinned:<project id>`: layout only, never story content).

### `PinnedCard` <sub>interface</sub>

```ts
interface PinnedCard {
  entryId: Id
  x: number
  y: number
  w: number
  h: number
  collapsed: boolean
  /** Its place among the tabs, from the first time it's folded: it keeps it while open, to go back to. */
  tab?: number
}
```

A pinned card: which entry, where, how big, and whether it's folded down to a tab.

### `inTabOrder` <sub>function</sub>

```ts
const inTabOrder = (cards: PinnedCard[]): PinnedCard[] => …
```

Cards in the order of their tabs.

### `moveTabBefore` <sub>function</sub>

```ts
function moveTabBefore(cards: PinnedCard[], entryId: Id, before: Id | null): PinnedCard[]
```

Put a card's tab before another's, or last.

### `Rect` <sub>interface</sub>

```ts
interface Rect {
  x: number
  y: number
  w: number
  h: number
}
```

A rectangle in screen pixels.

### `CARD_SIZE` <sub>const</sub>

```ts
const CARD_SIZE = { w: 330, h: 520 }
```

A new card's size.

### `CARD_MIN` <sub>const</sub>

```ts
const CARD_MIN = { w: 240, h: 180 }
```

The smallest a card can be resized to.

### `SNAP` <sub>const</sub>

```ts
const SNAP = 24
```

Within this distance of the window's edge, a card snaps to it.

### `EDGE_GAP` <sub>const</sub>

```ts
const EDGE_GAP = 12
```

The gap a snapped card keeps from the edge.

### `placeNew` <sub>function</sub>

```ts
function placeNew(open: Rect[], room: Rect, from: Rect | null, size = CARD_SIZE): Rect
```

Where a new card goes: beside what was clicked (`from`), or at the right of
the room when nothing was or there's no space by it. One that would
land right on an open card steps down and left from it.

### `Edge` <sub>type</sub>

```ts
type Edge = 'e' | 's' | 'w' | 'se' | 'sw'
```

A side or corner a card is resized from, by the compass.

### `resized` <sub>function</sub>

```ts
function resized(r: Rect, edge: Edge, dx: number, dy: number): Rect
```

A card with one of its edges dragged this far. The opposite edge stays put, and it never gets smaller than CARD_MIN.

### `settleRect` <sub>function</sub>

```ts
function settleRect(r: Rect, viewport: { w: number; h: number }): Rect
```

Keep a card on screen, and snap it to any edge it was let go near.

### `readPinned` <sub>function</sub>

```ts
function readPinned(raw: string | null): PinnedCard[]
```

Read a project's pinned cards, dropping anything malformed.

### `useFloatingCards` <sub>const</sub>

```ts
const useFloatingCards
```

The pinned cards of the open project.

---

## src/features/codex/relationshipActions.ts

[Source](../src/features/codex/relationshipActions.ts)

Relationship actions shared by the canvas (drag between cards, right-click
an edge) and the codex inspector, so both ask and act the same way.

### `addLinkWith` <sub>function</sub>

```ts
function addLinkWith(from: Id, to: Id, label: string, kind?: LinkKind, sides?: Pick<Relationship, 'fromSide' | 'toSide'>): string | null
```

Add a link with its words and kind as one step to undo.
- **Returns:** What's wrong, in words, when it can't be added; null once it is.

### `cardName` <sub>function</sub>

```ts
function cardName(id: Id): string
```

A card's name for messages: an entry's name or a chapter's title.

### `removeRelationship` <sub>function</sub>

```ts
async function removeRelationship(rel: Relationship): Promise<void>
```

Remove a link. The last one between two cards takes their note with it, so then it asks first.

### `LinkMenuOptions` <sub>interface</sub>

```ts
interface LinkMenuOptions {
  /** Opens the form for another link between the same cards, wherever that is. */
  another?: () => void
  /** Opens the form for how it changes from a chapter on. */
  change?: () => void
  /** The chapter it's looked at in (null: the start): its words, kind and color there are what's edited. */
  asOf?: Id | null
}
```

What a link's menu can do beyond the link itself, and the chapter it's looked at in.

### `relationshipMenu` <sub>function</sub>

```ts
function relationshipMenu({ id }: Pick<Relationship, 'id'>, { another, change, asOf = null }: LinkMenuOptions = {}): MenuEntry[]
```

Menu entries for one link as it stands at a chapter: label, color, its kind
(each with its line), how it changes, remove. (Links have no direction.)

---

## src/features/codex/selectionName.ts

[Source](../src/features/codex/selectionName.ts)

Whether a selection in the prose looks like a name to add to the codex
(used by "Add to codex" in the manuscript's right-click menu).

### `nameFromSelection` <sub>function</sub>

```ts
function nameFromSelection(selection: string, codex: Record<Id, CodexEntry>): string | null
```

The name a selection would make, or null when it doesn't look like one (too
long, several lines, nothing left after trimming) or the codex already
knows it. Quotes, trailing punctuation and a possessive are trimmed
("“Voss's,”" → "Voss").

---

## src/features/codex/storyTimeStore.ts

[Source](../src/features/codex/storyTimeStore.ts)

The chapter the canvas and the entry panels are looking at, for whatever
changes over the story. It follows the chapter you're in until another is
picked (the canvas's "Links at" slider, or a step in a pair's links);
opening a chapter goes back to following.

### `useStoryTimeStore` <sub>const</sub>

```ts
const useStoryTimeStore
```

The chapter picked: null for the start of the book, undefined while it follows the one you're in.

### `useStoryTime` <sub>function</sub>

```ts
function useStoryTime(): Id | null
```

The chapter to show things as of (null: the start of the book).

---

## src/features/codex/strip.ts

[Source](../src/features/codex/strip.ts)

The chapter strip on an entry's panel and floating card, worked out without
React: one slot for each chapter of the book, with how often the entry is
named there and which of its details change there. Moving along the strip
picks the chapter the details read as of (ChapterStrip.tsx draws it,
useChapterPick.ts keeps the pick).

### `StripChapter` <sub>interface</sub>

```ts
interface StripChapter {
  chapterId: Id
  /** Position in the book (0-based). */
  index: number
  title: string
  /** How many times the entry is named there (0: not in it). */
  count: number
  /** The chapter, or a scene of it, is seen through them. */
  pov?: boolean
  /** The details that change from this chapter on. */
  changes: string[]
}
```

One chapter on the strip.

### `START_SLOT` <sub>const</sub>

```ts
const START_SLOT = -1
```

The slot before the first chapter, where the starting values are (chapters count from 0).

### `chapterShort` <sub>function</sub>

```ts
function chapterShort(index: number, title: string): string
```

A chapter's number and title, short: "Ch 3: The Wake".

### `stripOf` <sub>function</sub>

```ts
function stripOf(entry: CodexEntry, project: Project, apps: Appearances): StripChapter[]
```

Every chapter of the book in order, as an entry's strip shows it.

### `barHeight` <sub>function</sub>

```ts
function barHeight(count: number, most: number): number
```

How tall a chapter's bar is, from 0 to 1. Bars are measured against the
chapter that names the entry most, or a few mentions if that's more, so a
name dropped once doesn't fill the strip.

### `slotAt` <sub>function</sub>

```ts
function slotAt(x: number, width: number, slots: number): number
```

Which of `slots` equal slots is under `x`, measured from the strip's left edge. Past either end is the slot at that end.

### `timesNamed` <sub>function</sub>

```ts
function timesNamed(count: number): string
```

How often, in words: "once", "twice", "7 times".

### `presence` <sub>function</sub>

```ts
function presence(c: { count: number; pov?: boolean }): string
```

How an entry is in a chapter, in words: whose eyes it's seen through, or how often they're named.

### `around` <sub>function</sub>

```ts
function around(strip: StripChapter[], at: number): { before?: StripChapter; after?: StripChapter }
```

The nearest chapters before and after one that name the entry ("Last seen in 13, back in 22").

### `stripKey` <sub>function</sub>

```ts
function stripKey(key: string, at: number, strip: StripChapter[], first: number): number | null
```

Where a key moves to on the strip, or null for keys that don't move it.
Arrows go one chapter at a time, Home and End to the ends, Page Up and
Page Down to the next and previous chapter that names the entry.
- `first`: The first slot: 0, or START_SLOT when there's one before the first chapter.

### `slotSummary` <sub>function</sub>

```ts
function slotSummary(c: StripChapter): string
```

A slot in words, for its tooltip and for screen readers: "Ch 3: The Wake · twice · Status changes".

---

## src/features/codex/tabDrag.ts

[Source](../src/features/codex/tabDrag.ts)

### `TabSpan` <sub>interface</sub>

```ts
interface TabSpan {
  x: number
  w: number
}
```

Where a tab sits on the strip, in pixels.

### `TAB_GAP` <sub>const</sub>

```ts
const TAB_GAP = 6
```

The gap between two tabs, in pixels (as in cardTabs.css).

### `dropAt` <sub>function</sub>

```ts
function dropAt(tabs: TabSpan[], from: number, dx: number): number
```

Which place a tab would take if let go after being dragged `dx` pixels: past a neighbor once it covers half of it.

### `makeWay` <sub>function</sub>

```ts
function makeWay(tabs: TabSpan[], from: number, to: number, i: number): number
```

How far a tab moves aside while the one at `from` is held over the place `to`.

---

## src/features/codex/ties.ts

[Source](../src/features/codex/ties.ts)

An entry's links, gathered by who they're with: one tie per person, place
or chapter, however many links it has. Sorting and searching them, and
where two entries meet in the story. Pure (DossierLinks draws it).

### `Tie` <sub>interface</sub>

```ts
interface Tie {
  otherId: Id
  links: Relationship[]
}
```

Everything that links an entry with one other card, the top link first.

### `tiesOf` <sub>function</sub>

```ts
function tiesOf(project: Pick<Project, 'relationships'>, entryId: Id): Tie[]
```

An entry's ties, in the order they were first made.

### `inOrder` <sub>function</sub>

```ts
function inOrder(ties: Tie[], order: Id[] = []): Tie[]
```

Ties in the writer's own order (`CodexEntry.linkOrder`); any not in it come after, as they were.

### `movedTo` <sub>function</sub>

```ts
function movedTo<T>(list: T[], from: number, to: number): T[]
```

A list with the item at one place moved to another.

### `linkWords` <sub>function</sub>

```ts
function linkWords(project: LinkKindSource, rel: Relationship): string
```

What a link says, or its kind when it has no words; empty for a plain link without any.

### `tieSummary` <sub>function</sub>

```ts
function tieSummary(project: LinkKindSource, tie: Tie): string
```

A tie in a few words: its top link (or the first that says anything), and how many more there are ("sisters +2").

### `tieFits` <sub>function</sub>

```ts
function tieFits(project: LinkKindSource, tie: Tie, name: string, query: string): boolean
```

Whether a tie fits a search: by the other card's name, by what any of its links says anywhere in the story, or by the note on them.

### `TieSort` <sub>type</sub>

```ts
type TieSort = 'order' | 'together' | 'kind'
```

How ties are ordered: the writer's own order (as they were made, until some are moved), by chapters together, or under each kind of link.

### `TieGroup` <sub>interface</sub>

```ts
interface TieGroup {
  kind?: LinkKindInfo
  ties: Tie[]
}
```

Ties that belong together, under a kind of link if they're sorted by one.

### `sortTies` <sub>function</sub>

```ts
function sortTies(project: LinkKindSource, ties: Tie[], sort: TieSort, together: (otherId: Id) => number): TieGroup[]
```

Put ties in order. By kind, each goes under the kind of its first link that
has one, and plain ones come last.
- `together`: How many chapters the entry shares with each other card.

### `PairChapter` <sub>interface</sub>

```ts
interface PairChapter {
  chapterId: Id
  /** Position in the book (0-based). */
  index: number
  title: string
  who: 'both' | 'first' | 'second' | 'neither'
}
```

One chapter of the book, and which of two entries it has.

### `pairChapters` <sub>function</sub>

```ts
function pairChapters(project: Pick<Project, 'chapterOrder' | 'chapters'>, apps: Appearances, a: Id, b: Id): PairChapter[]
```

Every chapter in order, and which of two entries each one names.

### `Meeting` <sub>interface</sub>

```ts
interface Meeting {
  /** The sentence (or the few) that names them both. */
  line: string
  /** The second one's name as it's written there, and which match of it in the chapter that is (0-based): where to open the chapter. */
  name: string
  nth: number
}
```

Where two entries are first named in the same paragraph.

### `meetingIn` <sub>function</sub>

```ts
function meetingIn(chapter: Chapter, a: CodexEntry, b: CodexEntry): Meeting | null
```

The first paragraph of a chapter that names two entries, cut down to the
sentences between their closest mentions. Null when no paragraph has both.

---

## src/features/codex/useChapterPick.ts

[Source](../src/features/codex/useChapterPick.ts)

### `ChapterPick` <sub>interface</sub>

```ts
interface ChapterPick {
  /** Every chapter of the book, as the entry's strip shows it. */
  strip: StripChapter[]
  /** The chapters that name the entry, with their first mention. */
  appearances: Appearance[]
  /** The chapter picked, or null for the start of the book. */
  asOf: Id | null
  /** Whether the writer picked it (rather than it following the chapter they're in). */
  chosen: boolean
  /** Whether the strip has a place before the first chapter: once a detail changes in the book, the start is somewhere to go back to. */
  hasStart: boolean
  /** Look at another chapter (null: the start). Picking the chapter you're in goes back to following it. */
  pick: (chapterId: Id | null) => void
}
```

The chapter an entry's panel is looking at, and what the strip needs to show it.

### `useChapterPick` <sub>function</sub>

```ts
function useChapterPick(entry: CodexEntry): ChapterPick
```

Which chapter an entry's panel looks at: the one the writer picked, on its
strip or for the whole canvas (storyTimeStore), whichever came last; else the chapter they're in; else the first that names the entry;
else the start. A picked chapter since deleted goes back to following.

### `openAtMention` <sub>function</sub>

```ts
function openAtMention(chapterId: Id, name?: string, nth = 0): void
```

Open a chapter, at a mention of `name` when it's given: the first, or match number `nth` (found in the find bar, as the timeline does).

---

## src/features/codex/useTieDrag.ts

[Source](../src/features/codex/useTieDrag.ts)

Picking up an entry's links to put them in your own order: rows of any
height, or tiles in a grid. While one is held the others make way (with
CSS `order`, so nothing moves in the document until it's let go), it
follows the pointer, and the panel scrolls at its edges. Escape puts it
back. Shift+arrow does the same from the keyboard.

### `nearestBox` <sub>function</sub>

```ts
function nearestBox(boxes: Box[], x: number, y: number): number
```

Which box a point is in, or nearest to: the place something dragged there would take.

### `TieHandle` <sub>interface</sub>

```ts
interface TieHandle {
  /** Its place while something is dragged. */
  order?: number
  held: boolean
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void
  /** Whether a click is only the end of a drag. */
  wasDrag: () => boolean
}
```

What a row or tile needs to be picked up.

### `useTieDrag` <sub>function</sub>

```ts
function useTieDrag(ids: Id[], sideways: boolean, onPlace: ((ids: Id[]) => void) | null)
```

Drag the children of a list into another order. Each child has its id in
`data-tie`, and the list is positioned.
- `ids`: The ids in the order they're shown.
- `sideways`: The children sit side by side too (tiles), so one follows the pointer both ways.
- `onPlace`: Takes the new order. Null while the order can't be changed.

---

## src/features/comments/CommentMargin.tsx

[Source](../src/features/comments/CommentMargin.tsx)

### `CommentMargin` <sub>component</sub>

```ts
function CommentMargin({ editor, columnsRef }: { editor: Editor; columnsRef: RefObject<HTMLDivElement | null> })
```

The comments beside the page: one card per comment, level with its passage.
The caret inside a commented passage brings its card forward; the card's
passage is highlighted while it's in focus.

---

## src/features/comments/commentMark.ts

[Source](../src/features/comments/commentMark.ts)

Prose comments: notes in the margin about a passage, kept apart from the
canvas's notes. A comment is a mark on its passage, carrying the note
itself, so it lives in the chapter's own document: it moves as the prose
is edited, goes with snapshots and backups, and the editor's undo covers
adding, editing and removing it. Exports, search and word counts read only
the text, so comments never reach the manuscript.

Comments may overlap (`excludes: ''`); typing at a passage's edge doesn't
stretch it (`inclusive: false`). Pasted text never brings comments along:
the mark has no HTML form to read back.

### `CommentAuthor` <sub>type</sub>

```ts
type CommentAuthor = 'writer' | (string & {})
```

Who wrote a comment: the writer, a companion (by id), or a beta reader (`reader:<name>`).

### `READER_PREFIX` <sub>const</sub>

```ts
const READER_PREFIX = 'reader:'
```

How a beta reader's comments name their author: `reader:Sam`.

### `readerOf` <sub>function</sub>

```ts
const readerOf = (author: CommentAuthor): string | null => …
```

The beta reader who wrote a comment, or null when it's the writer's or a companion's.

### `CommentAttrs` <sub>interface</sub>

```ts
interface CommentAttrs {
  id: string
  /** The note. Empty only while it's first being written. */
  text: string
  author: CommentAuthor
  /** When it was written (ISO). */
  created: string
  /** Dealt with: hidden from the margin unless resolved ones are shown. */
  resolved: boolean
}
```

A comment's fields, as stored on its mark.

### `COMMENT_MARK` <sub>const</sub>

```ts
const COMMENT_MARK = 'comment'
```

The mark's name in the schema and in saved chapters.

### `CommentMark` <sub>const</sub>

```ts
const CommentMark
```

The comment mark (part of `manuscriptSchema`).

---

## src/features/comments/comments.ts

[Source](../src/features/comments/comments.ts)

Reading and changing the comments in a chapter's document (see
commentMark.ts). Every change is one editor transaction, so it's one undo
step in the editor.

### `ProseComment` <sub>interface</sub>

```ts
interface ProseComment extends CommentAttrs {
  /** Where the passage starts and ends (the first and last place it covers). */
  from: number
  to: number
  /** The passage's text, shortened for display. */
  quote: string
}
```

A comment and where its passage is.

### `GAP` <sub>const</sub>

```ts
const GAP = 8
```

Space between stacked cards in the margin.

### `stackCards` <sub>function</sub>

```ts
function stackCards(anchors: number[], heights: number[], gap = GAP): number[]
```

Cards from top to bottom: each beside its passage, or just below the card
above it when passages are close together.

### `collectComments` <sub>function</sub>

```ts
function collectComments(doc: PMNode): ProseComment[]
```

Every comment in the document, in reading order.

### `commentsAt` <sub>function</sub>

```ts
function commentsAt(comments: ProseComment[], pos: number): ProseComment[]
```

The comments covering a position, innermost (shortest) first.

### `addComment` <sub>function</sub>

```ts
function addComment(editor: Editor, { text = '', author = 'writer' }: { text?: string; author?: CommentAuthor } = {}): string | null
```

Comment on the selected passage.
- **Returns:** the new comment's id, or null when nothing is selected.

### `addCommentAt` <sub>function</sub>

```ts
function addCommentAt(editor: Editor, from: number, to: number, { text = '', author = 'writer' }: { text?: string; author?: CommentAuthor } = {}): string | null
```

Comment on the passage between two positions (a companion's read-through, say).

### `addComments` <sub>function</sub>

```ts
function addComments(editor: Editor, items: { from: number; to: number; text: string }[], author: CommentAuthor): string[]
```

Several comments at once, in one transaction (one undo step): a
companion's read-through notes, say. Empty ranges are skipped.
- **Returns:** the new comments' ids.

### `updateComment` <sub>function</sub>

```ts
function updateComment(editor: Editor, id: string, patch: Partial<Pick<CommentAttrs, 'text' | 'resolved'>>)
```

Change a comment's note or resolved state.

### `deleteComment` <sub>function</sub>

```ts
function deleteComment(editor: Editor, id: string)
```

Remove a comment; its passage stays as it was.

### `deleteComments` <sub>function</sub>

```ts
function deleteComments(editor: Editor, ids: string[])
```

Remove several comments in one transaction (one undo step).

---

## src/features/comments/commentsStore.ts

[Source](../src/features/comments/commentsStore.ts)

### `useCommentsStore` <sub>const</sub>

```ts
const useCommentsStore
```

UI state for prose comments (see comments.ts for the comments themselves).

---

## src/features/comments/startComment.ts

[Source](../src/features/comments/startComment.ts)

Starting a comment on the selected passage: from the shortcut
(Ctrl+Alt+M), the Story menu, or the manuscript's right-click menu
(registered here). The new comment's card opens in the margin for its note.

### `startComment` <sub>function</sub>

```ts
function startComment(): boolean
```

Comment on the open chapter's selection and open its card for writing.
- **Returns:** false when there's no editor or no selection.

---

## src/features/crashReports/CrashBoundary.tsx

[Source](../src/features/crashReports/CrashBoundary.tsx)

### `CrashBoundary` <sub>class</sub>

```ts
class CrashBoundary
```

Catches errors while drawing part of the app, keeps a crash report, and
shows a calm message in that part's place instead of a blank window. The
rest of the app keeps working; the whole-window one saves the work first.

---

## src/features/crashReports/CrashReportsDialog.tsx

[Source](../src/features/crashReports/CrashReportsDialog.tsx)

### `CrashReportsDialog` <sub>component</sub>

```ts
function CrashReportsDialog()
```

Help → Crash reports…: the reports kept on this computer. Each can be read
exactly as it would be saved, given a note on what you were doing, and
saved as a text file (or copied) to send yourself; or deleted. Inkwell
never sends them.

---

## src/features/crashReports/crashStore.ts

[Source](../src/features/crashReports/crashStore.ts)

### `useCrashStore` <sub>const</sub>

```ts
const useCrashStore = create<CrashState>()(() => ({ reports: load(), open: false }))
```

Crash reports kept on this computer, and whether their dialog is open (Help → Crash reports…).

### `crashContext` <sub>function</sub>

```ts
function crashContext(): CrashContext
```

The app around a crash: version, desktop or browser, the system, the skin (built-in id only) and the view.

### `recordCrash` <sub>function</sub>

```ts
function recordCrash(caught: CaughtError): void
```

Keep a report of an error (when the writer keeps crash reports). Never
throws: a failure while recording is dropped rather than looping.

### `deleteCrashReports` <sub>function</sub>

```ts
function deleteCrashReports(id?: string): void
```

Delete one report, or all of them.

### `installCrashHandlers` <sub>function</sub>

```ts
function installCrashHandlers(target: Window = window): () => void
```

Catch errors nothing else caught (thrown in event handlers, timers, failed
promises) and keep reports of them. Render errors are caught by
`CrashBoundary`. Call once at startup.
- **Returns:** a function that stops catching (tests).

---

## src/features/cuttings/CuttingsPanel.tsx

[Source](../src/features/cuttings/CuttingsPanel.tsx)

### `CuttingsPanel` <sub>component</sub>

```ts
function CuttingsPanel()
```

The cuttings drawer, shown in place of the chapters: passages taken out of
the book, newest first, each to put back at the cursor. Those back in the
book are listed apart, to clear. Never exported or sent to the companion.

---

## src/features/cuttings/cuttings.ts

[Source](../src/features/cuttings/cuttings.ts)

Cuttings: passages taken out of the chapters and kept with the book, each
remembering where it came from. The rule everywhere is that a passage is
never lost: putting one back leaves its cutting, marked, until the writer
clears it, and undoing something else never takes one away.

### `cuttingsOf` <sub>function</sub>

```ts
function cuttingsOf(project: Pick<Project, 'cuttings'>): Cutting[]
```

The cuttings, oldest first (empty when there are none).

### `cuttingText` <sub>function</sub>

```ts
function cuttingText(content: JSONContent[]): string
```

A cutting's words, one paragraph per line, as a chapter's text is flattened (so one can be found in the other).

### `addCutting` <sub>function</sub>

```ts
function addCutting(project: Project, cutting: Cutting): Project
```

The project with a passage added to its cuttings.

### `markPutBack` <sub>function</sub>

```ts
function markPutBack(project: Project, id: Id, chapterId: Id): Project
```

The project with a cutting marked as put back into a chapter.

### `removeCuttings` <sub>function</sub>

```ts
function removeCuttings(project: Project, ids: Id[]): Project
```

The project without some cuttings.

### `isBack` <sub>function</sub>

```ts
function isBack(project: Pick<Project, 'chapters'>, cutting: Cutting): boolean
```

Whether a cutting is in the book again, going by the words in it, never
just by having been put back: that can be undone on the page, and clearing
it then would lose it. One counts as back when
- its exact words are in the chapter they came from (the cut was undone), or
- any sentence of it is in the chapter it was put into (the rest may have
  been edited since).

### `mergeCuttings` <sub>function</sub>

```ts
function mergeCuttings(target: Cutting[] | undefined, live: Cutting[] | undefined): Cutting[] | undefined
```

The cuttings after an undo: those it goes back to, and every one there is
now, so undoing something else never takes a passage away.

### `shownCuttings` <sub>function</sub>

```ts
function shownCuttings(project: Pick<Project, 'cuttings' | 'chapters'>, query = ''): { out: Cutting[]; back: Cutting[] }
```

The cuttings to show for a search, newest first: those still out of the book, and those back in it.

### `chapterTitleOf` <sub>function</sub>

```ts
function chapterTitleOf(project: Pick<Project, 'chapters'>, cutting: Cutting): string
```

The chapter a cutting came from, by its title now, or as it was if the chapter's gone.

---

## src/features/cuttings/cuttingsActions.ts

[Source](../src/features/cuttings/cuttingsActions.ts)

Cutting a passage from the open chapter, putting one back, and clearing the
drawer. The page's own undo covers the page; the drawer keeps its copy
through all of it (cuttings.ts).

### `cutPassage` <sub>function</sub>

```ts
function cutPassage(): boolean
```

Move the selected passage from the page to the cuttings. The first one
opens the drawer, to show where it went.
- **Returns:** false when there's no page or nothing selected.

### `putBack` <sub>function</sub>

```ts
function putBack(cutting: Cutting): boolean
```

Put a cutting into the open chapter at the cursor, selected so it's easy
to see. It stays in the drawer, listed as back, until it's cleared.
- **Returns:** false when no chapter is open to put it in.

### `deleteCutting` <sub>function</sub>

```ts
async function deleteCutting(cutting: Cutting): Promise<void>
```

Throw a cutting away, asking first: it may be the only copy.

### `clearCuttings` <sub>function</sub>

```ts
function clearCuttings(ids: Id[]): void
```

Clear cuttings that are back in the book.

---

## src/features/cuttings/cuttingsStore.ts

[Source](../src/features/cuttings/cuttingsStore.ts)

### `useCuttingsStore` <sub>const</sub>

```ts
const useCuttingsStore
```

Cuttings drawer state: open or closed, and what's being looked for.

---

## src/features/cuttings/menuContributions.ts

[Source](../src/features/cuttings/menuContributions.ts)

"Move to cuttings" in the manuscript's right-click menu, for a selection. Imported once by the app shell.

---

## src/features/cuttings/passage.ts

[Source](../src/features/cuttings/passage.ts)

Taking a passage out of a chapter's document, and putting one back in. Both
make one editor transaction, so each is one undo step on the page.

### `Passage` <sub>interface</sub>

```ts
interface Passage {
  content: JSONContent[]
  inline: boolean
}
```

A passage taken from a chapter: whole paragraphs, or part of one (`inline`).

### `passageOf` <sub>function</sub>

```ts
function passageOf(state: EditorState): Passage | null
```

The passage selected, or null when there are no words in it.

### `removePassage` <sub>function</sub>

```ts
function removePassage(state: EditorState): Transaction
```

Take the selection out of the page, leaving no doubled space or empty paragraph where it was.

### `insertPassage` <sub>function</sub>

```ts
function insertPassage(state: EditorState, passage: Passage): Transaction
```

Put a passage into the page at the cursor (after anything selected, which
stays) and select it. Part of a paragraph goes in among the words, spaced;
whole paragraphs go between paragraphs, never splitting one.

---

## src/features/dialogue/DialogueDialog.tsx

[Source](../src/features/dialogue/DialogueDialog.tsx)

### `DialogueDialog` <sub>component</sub>

```ts
function DialogueDialog()
```

Dialogue by character: every line one character speaks, to check their voice.

---

## src/features/dialogue/dialogue.ts

[Source](../src/features/dialogue/dialogue.ts)

Dialogue by character: every spoken line in the book, and who says it, so
a writer can read one character's lines together and check their voice.

A paragraph's quoted parts are one line ("Yes," she said. "Come on." is one
line, two parts). Quotes are “double” (or "straight"), «guillemets», or
‘single’ (a ‘ opening a word, closed by a ’ after punctuation or before
the paragraph's end or more punctuation, so apostrophes stay apostrophes). A quote still open at the end of
a paragraph ends there.

Who speaks, from the most certain to the least:
- `set`: the writer said so, a character or nobody (kept in `Project.dialogueSpeakers`).
- `tag`: a character named beside a speech verb ("Mira said", "asked Voss").
- `beat`: the one character named in the paragraph's narration.
- `guess`: the first of several characters named, or, with nobody named,
  the one before last in a back-and-forth between two.
- `none`: no idea.
A back-and-forth ends at a scene break, or after two paragraphs without dialogue.

### `SpeakerSource` <sub>type</sub>

```ts
type SpeakerSource = 'set' | 'tag' | 'beat' | 'guess' | 'none'
```

How sure the speaker is (see the file comment).

### `DialogueLine` <sub>interface</sub>

```ts
interface DialogueLine {
  /** Stable for the same words in the same chapter: what a writer's correction is kept under. */
  key: string
  chapterId: Id
  /** Document positions from the first quoted part's start to the last one's end. */
  from: number
  to: number
  /** The quoted parts, joined with " … ". */
  text: string
  words: number
  speaker: Id | null
  how: SpeakerSource
}
```

One paragraph's spoken words.

### `QuotePart` <sub>interface</sub>

```ts
interface QuotePart {
  from: number
  to: number
}
```

A quoted stretch of a paragraph: offsets of the words inside the marks.

### `SPEECH_VERBS` <sub>const</sub>

```ts
const SPEECH_VERBS
```

Words that say someone spoke ("Mira said", "asked Voss").

### `quoteParts` <sub>function</sub>

```ts
function quoteParts(text: string): QuotePart[]
```

The quoted parts of a paragraph's text (see the file comment).

### `lineKey` <sub>function</sub>

```ts
function lineKey(chapterId: Id, text: string): string
```

A short, stable key for a line: its chapter and a hash of its words.

### `speakerFromNarration` <sub>function</sub>

```ts
function speakerFromNarration(narration: string, names: NameMatch[]): { speaker: Id | null; how: SpeakerSource }
```

Who speaks in one paragraph, from its narration (the text outside the quotes).

### `chapterLines` <sub>function</sub>

```ts
function chapterLines(doc: PMNode, chapterId: Id, match: (text: string) => NameMatch[], overrides: Record<string, Id> = {}): DialogueLine[]
```

Every spoken line in one chapter's document, with its speaker.

### `speakerAt` <sub>function</sub>

```ts
function speakerAt(project: Project, doc: PMNode, chapterId: Id, pos: number): { speaker: Id | null } | null
```

Who says the words at a position of a chapter's document.
- **Returns:** null outside the quotes; a null speaker when nobody's known.

### `dialogueLines` <sub>function</sub>

```ts
function dialogueLines(project: Project): DialogueLine[]
```

Every spoken line in the book, chapter by chapter.

### `linesBySpeaker` <sub>function</sub>

```ts
function linesBySpeaker(lines: readonly DialogueLine[]): Map<Id | null, DialogueLine[]>
```

Lines grouped by speaker (null: nobody known), each group in book order.

### `VoiceStats` <sub>interface</sub>

```ts
interface VoiceStats {
  lines: number
  words: number
  /** Words per line, to one decimal. */
  perLine: number
  /** Share of lines that ask something (0 to 1). */
  questions: number
  /** Share of lines that exclaim. */
  exclamations: number
}
```

A character's voice in numbers.

### `voiceStats` <sub>function</sub>

```ts
function voiceStats(lines: readonly DialogueLine[]): VoiceStats
```

How one character talks, in numbers.

### `setSpeaker` <sub>function</sub>

```ts
function setSpeaker(project: Project, key: string, speaker: Id | null | undefined): Project
```

The project with a line's speaker set by the writer (`null`: nobody), or back to the guess (`undefined`).

---

## src/features/dialogue/dialogueStore.ts

[Source](../src/features/dialogue/dialogueStore.ts)

### `useDialogueStore` <sub>const</sub>

```ts
const useDialogueStore
```

Whether "Dialogue by character" is open, and at whose lines.

---

## src/features/editorEdits/EditorDialog.tsx

[Source](../src/features/editorEdits/EditorDialog.tsx)

### `EditorDialog` <sub>component</sub>

```ts
function EditorDialog()
```

File → Your editor…: send a copy to edit, bring the changes back, and see how the review is going.

---

## src/features/editorEdits/EditsBar.tsx

[Source](../src/features/editorEdits/EditsBar.tsx)

### `EditWords` <sub>component</sub>

```ts
function EditWords({ quote, insert }: { quote: string; insert: EditorEditRun[][] })
```

A change as words out and words in, with paragraph ends marked.

### `EditsBar` <sub>component</sub>

```ts
function EditsBar({ chapterId }: { chapterId: Id })
```

Going through an editor's changes in the open chapter: the one being looked
at with the words round it, Accept and Reject, and on to the next, here and
then in the next chapter that has any. Nothing when there's no review on.

---

## src/features/editorEdits/applyEdit.ts

[Source](../src/features/editorEdits/applyEdit.ts)

Putting an editor's changes into a chapter. Whole paragraphs come and go
as paragraphs, "* * *" as a scene break, and a comment on words that are
replaced stays on the new ones. Pure but for the schema.

### `applyEdit` <sub>function</sub>

```ts
function applyEdit(tr: Transform, range: EditRange, insert: EditorEditRun[][])
```

Make a change at the place found for it.

### `withEdits` <sub>function</sub>

```ts
function withEdits(content: JSONContent, edits: readonly EditorEdit[]): { content: JSONContent; made: Id[] }
```

A chapter with changes made, for one that isn't open in the editor.
- **Returns:** the new content, and which changes were made (the rest weren't found).

### `placedInOrder` <sub>function</sub>

```ts
function placedInOrder<T extends EditRange>(found: readonly T[]): T[]
```

Changes in the order they come in the text, without any that run into the one before.

---

## src/features/editorEdits/editsExtension.ts

[Source](../src/features/editorEdits/editsExtension.ts)

TipTap extension showing an editor's changes in the prose: what they'd take
out is struck through, and what they'd put in stands beside it. They're
decorations, so nothing is in the chapter until it's accepted; they follow
the text as it's edited, and one whose words change under it goes from view.

### `PlacedEdit` <sub>interface</sub>

```ts
interface PlacedEdit {
  id: Id
  from: number
  to: number
  insert: EditorEditRun[][]
}
```

A change in the open chapter, and where it is.

### `REVIEW` <sub>const</sub>

```ts
const REVIEW = 'editorEditsReview'
```

What marks a transaction as the review's own.

### `placedEdits` <sub>function</sub>

```ts
const placedEdits = (state: EditorState): readonly PlacedEdit[] => …
```

The changes showing in the open chapter, in the order they come.

### `showEdits` <sub>function</sub>

```ts
function showEdits(editor: Editor, edits: readonly PlacedEdit[])
```

Show these changes, in place of any there were. They must be in order and not overlap (`placedInOrder`).

### `EditorEdits` <sub>const</sub>

```ts
const EditorEdits
```

The extension. Add it to the editor's `extensions`.

---

## src/features/editorEdits/findEdit.ts

[Source](../src/features/editorEdits/findEdit.ts)

Finding where an editor's change goes in a chapter as it is now. The
paragraph it was made in is found by its words, exactly or nearly (some of
its changes may be accepted already, or the writer has been at it since),
and the place in it by lining the two up word by word. A change whose own
words aren't there any more isn't found, never guessed at. Pure.

### `lineUp` <sub>function</sub>

```ts
function lineUp(a: string, b: string): Int32Array | null
```

For each character of `a`, the same one's place in `b`, or -1 where it's gone. Null when they're too long to line up.

### `quoteOf` <sub>function</sub>

```ts
function quoteOf({ paras, from, to }: Pick<EditorEdit, 'paras' | 'from' | 'to'>): string
```

The words a change takes out, with a line break for each paragraph's end.

### `AROUND` <sub>const</sub>

```ts
const AROUND = 80
```

How much of a neighbouring paragraph is kept to know it by.

### `EditRange` <sub>interface</sub>

```ts
interface EditRange {
  from: number
  to: number
}
```

Where a change goes: the document positions of what it takes out (the same twice when it only puts something in).

### `findEdit` <sub>function</sub>

```ts
function findEdit(blocks: readonly TextBlock[], edit: EditorEdit): EditRange | null
```

Where a change goes in a chapter's blocks (`textBlocks` with its scene breaks), or null when its words aren't there.

---

## src/features/editorEdits/review.ts

[Source](../src/features/editorEdits/review.ts)

An editor's changes on their way through a review: reading them out of the
returned file, matching them to the book's chapters, and keeping track of
what's been decided. Pure.

### `FoundEdits` <sub>interface</sub>

```ts
interface FoundEdits {
  /** The ones to go through, in reading order. */
  edits: EditorEdit[]
  /** Chapters whose title the editor changed, and what to: for the writer to do by hand. */
  titles: { chapterId: Id; to: string }[]
  /** Changes outside the chapters' text: to the title page, or to a chapter that isn't in the book. */
  elsewhere: number
  /** Changes the review already has, from bringing the same file back before. */
  known: number
}
```

The changes a returned file has for this book.

### `editsFor` <sub>function</sub>

```ts
function editsFor(project: Pick<Project, 'chapters' | 'chapterOrder' | 'editorEdits'>, file: ReturnedFile): FoundEdits
```

The changes in a returned file, matched to the book's chapters.

### `waiting` <sub>function</sub>

```ts
function waiting(project: Pick<Project, 'chapters' | 'editorEdits'>, chapterId?: Id): EditorEdit[]
```

The changes still to decide on, in chapters the book has: all of them, or one chapter's.

### `waitingByChapter` <sub>function</sub>

```ts
function waitingByChapter(project: Pick<Project, 'chapters' | 'chapterOrder' | 'editorEdits'>): { chapterId: Id; count: number }[]
```

The chapters with changes still to decide on, in the book's order, and how many.

### `decided` <sub>function</sub>

```ts
function decided(edits: readonly EditorEdit[], ids: readonly Id[], status?: EditorEdit['status']): EditorEdit[]
```

The changes with some decided on, or put back to waiting (no `status`).

---

## src/features/editorEdits/reviewActions.ts

[Source](../src/features/editorEdits/reviewActions.ts)

What the writer can do with an editor's changes: send a copy out, bring the
changes back, and accept or reject them, one at a time or together.

### `BEFORE_EDITS` <sub>const</sub>

```ts
const BEFORE_EDITS = 'Before your editor’s changes'
```

The label of the snapshots taken before many changes are accepted at once.

### `saveEditorCopy` <sub>function</sub>

```ts
async function saveEditorCopy(): Promise<string | null>
```

Save a Word copy of the whole book for an editor, with Track Changes already on. Null when cancelled, else where it went.

### `chooseEditedCopy` <sub>function</sub>

```ts
async function chooseEditedCopy(): Promise<void>
```

Choose the file an editor sent back; it waits in the window until the review is started.

### `startReview` <sub>function</sub>

```ts
async function startReview(): Promise<void>
```

Take the waiting file's changes into the review and its comments into the margins, and open the first chapter with changes.

### `reviewChapter` <sub>function</sub>

```ts
function reviewChapter(chapterId: Id)
```

Open a chapter at its first change.

### `placeWaiting` <sub>function</sub>

```ts
function placeWaiting(editor: Editor, edits: readonly EditorEdit[])
```

Show the chapter's waiting changes in the editor, each where its words are now.

### `acceptEdits` <sub>function</sub>

```ts
function acceptEdits(editor: Editor, ids: readonly Id[])
```

Accept changes showing in the open chapter, as one undo step.

### `rejectEdits` <sub>function</sub>

```ts
function rejectEdits(ids: Id[])
```

Leave the text as it is, and be done with a change.

### `takeBack` <sub>function</sub>

```ts
function takeBack(editor: Editor)
```

Take back the last decision.

### `followHistory` <sub>function</sub>

```ts
function followHistory(editor: Editor, tr: { docChanged: boolean; getMeta: (key: string) => unknown })
```

After any change to the page: undoing an accepted change puts it back in the review, and redoing it takes it out.

### `acceptWholeBook` <sub>function</sub>

```ts
async function acceptWholeBook(): Promise<number>
```

Accept every waiting change in the book, each chapter snapshotted first.
- **Returns:** how many were made; the ones whose words weren't found still wait.

### `finishReview` <sub>function</sub>

```ts
function finishReview()
```

End the review: what's still waiting is let go. The text stays as it is.

---

## src/features/editorEdits/reviewStore.ts

[Source](../src/features/editorEdits/reviewStore.ts)

### `PendingReview` <sub>interface</sub>

```ts
interface PendingReview {
  fileName: string
  file: ReturnedFile
}
```

A returned copy that's been read, waiting for the writer to start on it.

### `useReviewStore` <sub>const</sub>

```ts
const useReviewStore
```

What's on screen of an editor's changes. The changes themselves are the project's (`editorEdits`).

---

## src/features/editor/CastStrip.tsx

[Source](../src/features/editor/CastStrip.tsx)

### `CastStrip` <sub>component</sub>

```ts
function CastStrip({ chapterId, compact }: { chapterId: Id; compact?: boolean })
```

Who and what appears in this chapter, as faces along its header, most
mentioned first (from who-appears-where, the same data as the canvas).
In a chapter with scene breaks, the label switches it to the scene the
cursor is in. Click a face to pin their card while you write. Shows
nothing until the chapter mentions someone from the codex. `compact`, for
beside the title: fewer faces, and words only where there's a scene to pick.

---

## src/features/editor/ChapterEditor.tsx

[Source](../src/features/editor/ChapterEditor.tsx)

### `ChapterEditor` <sub>component</sub>

```ts
function ChapterEditor({ chapter }: { chapter: Chapter })
```

The writing surface. Mount with `key={chapter.id}` so each chapter gets a
fresh editor (and its own undo history).

---

## src/features/editor/NamePreview.tsx

[Source](../src/features/editor/NamePreview.tsx)

### `NamePreview` <sub>component</sub>

```ts
function NamePreview({ entryId, anchor }: { entryId: Id; anchor: DOMRect })
```

The preview itself: face, name, kind and summary, by the word.

---

## src/features/editor/WriteView.tsx

[Source](../src/features/editor/WriteView.tsx)

### `WriteView` <sub>component</sub>

```ts
function WriteView()
```

Full-size, unscaled writing view. The canvas is never used for typing.
Focus mode hides the header and footer (and, in App, the side panels);
typewriter mode keeps the current line centered. Split view puts another
chapter, or this one's notes, beside the page (features/split). Chapter
tabs over the header go back to chapters opened earlier (features/tabs);
the opt-in overview bar beside the page maps the chapter (features/overview).

---

## src/features/editor/chapterHeaderMenu.ts

[Source](../src/features/editor/chapterHeaderMenu.ts)

The writing view's ⋯ menu: what a chapter's header offers now and then, kept off the page until it's wanted or set.

### `moodMenu` <sub>function</sub>

```ts
function moodMenu(chapterId: Id): MenuEntry[]
```

Choosing a chapter's mood.

### `chapterHeaderMenu` <sub>function</sub>

```ts
function chapterHeaderMenu(chapterId: Id, button: Element): MenuEntry[]
```

The ⋯ menu itself. Its choices (whose eyes, which mood, which thread) open
as menus of their own from the same button; once set they show in the header.

---

## src/features/editor/codexNamesExtension.ts

[Source](../src/features/editor/codexNamesExtension.ts)

TipTap extension: names from the codex, marked in the prose.

Every name and alias of every entry is found with the companion's matcher
(`createNameMatcher`: whole words, longest first, a capitalised name only
counts capitalised) and marked with an inline decoration carrying the
entry's id and kind (`codex-name codex-name--character`, `data-entry`).
The chapter editor uses them for the hover preview and Ctrl+click to pin;
how visible they are is a preference (`proseNames`: off, on hover,
underlined), applied with CSS, and "off" draws none at all.

Words of the story's own languages (features/languages) are marked the same
way (`lang-word`, `data-word`), so pointing at one shows what it means.

Marks follow edits as you type and are found again after a short pause, or
at once when the codex or the preference changes.

### `codexNamesKey` <sub>const</sub>

```ts
const codexNamesKey = new PluginKey<DecorationSet>('codexNames')
```

Plugin key; a transaction with this meta set to true asks for the names to be found again.

### `CodexNames` <sub>const</sub>

```ts
const CodexNames
```

Codex names in the prose (see the file comment).

---

## src/features/editor/editorBridge.ts

[Source](../src/features/editor/editorBridge.ts)

### `editorBridge` <sub>const</sub>

```ts
const editorBridge
```

Lets other features (AI panel, command palette) act on the live editor
without prop-drilling. Only one chapter editor is mounted at a time.

---

## src/features/editor/editorMenu.ts

[Source](../src/features/editor/editorMenu.ts)

### `EDITOR_MENU_SLOT` <sub>const</sub>

```ts
const EDITOR_MENU_SLOT = 'editor'
```

Name of the manuscript's right-click menu slot, for `contributeToMenu`.

### `EditorMenuContext` <sub>interface</sub>

```ts
interface EditorMenuContext {
  /** The live editor. Re-check positions before editing; the doc may have changed. */
  editor: Editor
  /** Selected plain text, or '' if nothing is selected. */
  selection: string
  /** Document position under the pointer, or null if it's outside the text. */
  pos: number | null
}
```

What contributors to the manuscript's right-click menu receive.
Features use it to decide what to offer (e.g. spelling fixes for the word
under the pointer, Lunaris actions for the selection).

---

## src/features/editor/find/FindBar.tsx

[Source](../src/features/editor/find/FindBar.tsx)

### `FindBar` <sub>component</sub>

```ts
function FindBar({ editor, chapterId }: { editor: Editor; chapterId: string })
```

Find & replace bar above the manuscript (Ctrl+F / Ctrl+H).
Enter / Shift+Enter: next / previous. Escape: close and return to the text.

---

## src/features/editor/find/findBarStore.ts

[Source](../src/features/editor/find/findBarStore.ts)

### `useFindBarStore` <sub>const</sub>

```ts
const useFindBarStore
```

Find bar state: open/closed, query, replacement and options.

---

## src/features/editor/find/findExtension.ts

[Source](../src/features/editor/find/findExtension.ts)

Find & replace inside the open chapter, as a TipTap extension.

The plugin keeps the search options, every match (recomputed after each
edit, which is cheap) and which match is current. Matches are drawn as
decorations (`find-match`, `find-match--current`); the FindBar drives it
through the commands below. Matches never span paragraphs.

### `FindOptions` <sub>interface</sub>

```ts
interface FindOptions {
  query: string
  caseSensitive: boolean
  /** Only match whole words ("lantern" won't match "lanterns"). */
  wholeWord: boolean
}
```

What to look for.

### `FindMatch` <sub>interface</sub>

```ts
interface FindMatch {
  from: number
  to: number
}
```

One match, as document positions.

### `FindState` <sub>interface</sub>

```ts
interface FindState {
  options: FindOptions
  matches: FindMatch[]
  /** Index into `matches` of the highlighted match, or -1. */
  current: number
  decorations: DecorationSet
}
```

The plugin's state, readable with `findKey.getState(editor.state)`.

### `findKey` <sub>const</sub>

```ts
const findKey = new PluginKey<FindState>('find')
```

Plugin key, for reading find state from components.

### `findPattern` <sub>function</sub>

```ts
function findPattern(options: FindOptions): RegExp | null
```

The global regular expression for a search, or null for an empty query.
Shared with project-wide search so both agree on what matches.

### `findMatches` <sub>function</sub>

```ts
function findMatches(doc: PMNode, options: FindOptions): FindMatch[]
```

Every match of `options` in `doc`, in document order. Also used by
project-wide search, so match numbers agree with the editor's.

### `Find` <sub>const</sub>

```ts
const Find
```

The extension. Add it to the editor's `extensions`.

---

## src/features/editor/nameAutocompleteExtension.ts

[Source](../src/features/editor/nameAutocompleteExtension.ts)

TipTap extension: codex names completed as you type. While a word you're
typing could be the start of a name ("Vo" for "Voss"), the rest shows as
faint text after the cursor; Tab accepts it, Escape dismisses it, and any
other key just keeps writing. Tab does nothing special without a
suggestion. Off with the preference `nameAutocomplete`.

Nothing is suggested while text is still being composed (an input method,
or Windows voice typing with Win+H): a widget at the cursor would split
the text that isn't committed yet.

### `nameAutocompleteKey` <sub>const</sub>

```ts
const nameAutocompleteKey = new PluginKey<Suggestion | null>('nameAutocomplete')
```

Plugin key; a transaction with this meta set to null dismisses the suggestion.

### `NameAutocomplete` <sub>const</sub>

```ts
const NameAutocomplete
```

Codex names completed as you type (see the file comment).

---

## src/features/editor/nameCompletion.ts

[Source](../src/features/editor/nameCompletion.ts)

### `Completion` <sub>interface</sub>

```ts
interface Completion {
  name: string
  rest: string
}
```

A suggestion: the full name and the part still to type.

### `completableNames` <sub>function</sub>

```ts
function completableNames(names: string[]): string[]
```

The names worth completing: capitalised, longer than what triggers a suggestion, each once.

### `completionFor` <sub>function</sub>

```ts
function completionFor(before: string, names: string[]): Completion | null
```

The best completion for the text just before the cursor, or null. The typed
part must start a word, match the start of a name exactly (capital
included), and leave something to add. Of several, the longest typed match
wins ("Captain V" → "Captain Voss" over "V…"), then the shortest name.

---

## src/features/editor/openEditor.ts

[Source](../src/features/editor/openEditor.ts)

### `editorFor` <sub>function</sub>

```ts
function editorFor(chapterId: Id): Promise<Editor | null>
```

The editor for a chapter, opening it in the writing view if needed.
Resolves to null if it doesn't open within a few seconds.

### `openChapterAt` <sub>function</sub>

```ts
async function openChapterAt(chapterId: Id, from: number, to = from): Promise<boolean>
```

Open a chapter in the writing view with a passage selected (or the caret
at `from`), scrolled to the middle of the page: "jump to fix" from reading mode.
- **Returns:** false if the chapter didn't open.

---

## src/features/editor/paragraphs.ts

[Source](../src/features/editor/paragraphs.ts)

A chapter's paragraphs as sent to the model (proofreading, read-through
notes): their text and where they were, and finding them again after the
writer kept typing.

### `LEAF` <sub>const</sub>

```ts
const LEAF = '￼'
```

Leaf nodes (hard breaks) as one character, so text offsets match document positions.

### `SentParagraph` <sub>interface</sub>

```ts
interface SentParagraph {
  text: string
  pos: number
}
```

A paragraph as sent: its text and where it was.

### `paragraphsOf` <sub>function</sub>

```ts
function paragraphsOf(doc: PMNode, range?: { from: number; to: number }): SentParagraph[]
```

Non-empty paragraphs (textblocks), optionally only those overlapping [from, to).

### `findParagraph` <sub>function</sub>

```ts
function findParagraph(doc: PMNode, para: SentParagraph): number | null
```

The paragraph's current position: the unchanged block nearest to where it was, or null if it changed.

---

## src/features/editor/pictures.ts

[Source](../src/features/editor/pictures.ts)

Pictures and new pages in the prose (domain/pictures.ts). On the writing
page each is one quiet line, so it stays a page for words; the Layout view
is where they're seen and set. A double click, or Enter while one is
selected, goes there. Reading mode shows the pictures themselves
(`withShownPictures`).

### `Picture` <sub>const</sub>

```ts
const Picture
```

A picture in the text. Part of `manuscriptSchema`.

### `PageBreak` <sub>const</sub>

```ts
const PageBreak
```

A new page in the text. Part of `manuscriptSchema`.

### `withShownPictures` <sub>function</sub>

```ts
const withShownPictures = (schema: Extensions): Extensions => …
```

`schema` for a page that's read, not written: its pictures are shown.

### `insertPageBreak` <sub>function</sub>

```ts
const insertPageBreak = (editor: Editor) => …
```

Start a new page at the cursor (after the current paragraph).

### `insertPicture` <sub>function</sub>

```ts
const insertPicture = (editor: Editor, picture: PictureInfo) => …
```

Put a picture at the cursor (after the current paragraph). Its data goes in the project first (`choosePicture`).

---

## src/features/editor/sceneBreak.ts

[Source](../src/features/editor/sceneBreak.ts)

### `SCENE_BREAK` <sub>const</sub>

```ts
const SCENE_BREAK = 'horizontalRule'
```

The node's name: kept as TipTap's `horizontalRule`, so older chapters, import and export read it as before.

### `fallbackSceneId` <sub>function</sub>

```ts
const fallbackSceneId = (ordinal: number) => …
```

The id a scene break without one gets: its place among the chapter's
breaks ("#1" for the first). The scene list uses the same key before the
chapter is next opened, so a summary typed in the outline stays with it.

### `sceneIdsTransaction` <sub>function</sub>

```ts
function sceneIdsTransaction(state: EditorState): Transaction | null
```

A transaction giving every scene break an id, unique in the chapter; null if they all have one.

### `SceneBreak` <sub>const</sub>

```ts
const SceneBreak
```

A scene break: the line between two scenes of a chapter, drawn as ⁂.
Each carries an id, so the scene after it keeps its summary
(`Chapter.sceneSummaries`) wherever the break moves. Typed as `***` or
`---` on an empty line, or inserted with Ctrl+Alt+Enter.

### `insertSceneBreak` <sub>function</sub>

```ts
function insertSceneBreak(editor: Editor): boolean
```

Put a scene break at the cursor (after the current paragraph), and the cursor after it.

---

## src/features/editor/schema.ts

[Source](../src/features/editor/schema.ts)

### `manuscriptSchema` <sub>const</sub>

```ts
const manuscriptSchema: Extensions
```

The extensions that define the manuscript's document schema: which nodes
and marks a chapter can contain. Anything that parses or produces chapter
content (the editor, tests, future importers) must use this same list, or
content it doesn't know about is silently dropped.

Comments are marks (see features/comments), so they belong here too, as do
notes (features/notes). Scene breaks replace StarterKit's horizontal rule
(same node name) to carry an id. Pictures and new pages are blocks too.

Behaviour-only extensions (Typography, Spellcheck) are added by the editor
itself; they don't change the schema.

---

## src/features/editor/typing.ts

[Source](../src/features/editor/typing.ts)

### `isTypingKey` <sub>function</sub>

```ts
const isTypingKey = (e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean => …
```

Whether a key press changes the text (letters, Enter, Backspace), rather than moving about or a shortcut.

### `onTyping` <sub>function</sub>

```ts
function onTyping(fn: (key: string) => void): () => void
```

Call `fn` for every key that changes the manuscript's text.
- **Returns:** a function that stops it.

---

## src/features/editor/typography.ts

[Source](../src/features/editor/typography.ts)

Typography as you type, each kind switchable (Settings → Writing → Typing).

The rules are TipTap's own (`@tiptap/extension-typography`), grouped:
- `quotes`: "straight" quotes become “curly” and ‘curly’ ones.
- `dashes`: two hyphens become an em dash (-- → —).
- `ellipses`: three dots become an ellipsis (... → …).
- `symbols`: everything else: arrows (-> →), ©, ™, ®, ℠, ½, ¼, ¾, ±, ≠,
  « », × and ² ³. Off by default: "(c)" in a list shouldn't become ©.

Every rule asks the preference when it fires, so a switch takes effect at
once, without rebuilding the editor. Backspace straight after a change
puts back what was typed (TipTap's `undoInputRule`).

### `TYPOGRAPHY_GROUPS` <sub>const</sub>

```ts
const TYPOGRAPHY_GROUPS: Record<keyof TypographyPrefs, ((override?: string) => InputRule)[]>
```

Which group each rule belongs to.

### `gated` <sub>function</sub>

```ts
function gated(rule: InputRule, on: () => boolean): InputRule
```

A rule that only fires while its group is switched on.

### `ProseTypography` <sub>const</sub>

```ts
const ProseTypography
```

Typography as you type, following the writer's preferences (see the file comment).

---

## src/features/editor/useLiveEditor.ts

[Source](../src/features/editor/useLiveEditor.ts)

### `useLiveEditor` <sub>function</sub>

```ts
function useLiveEditor(): Editor | null
```

The mounted chapter editor, re-rendering the caller on each of its
transactions (for panels that show marks living in the editor), or null
when no chapter is open.

---

## src/features/editor/useNamePreview.tsx

[Source](../src/features/editor/useNamePreview.tsx)

### `useNamePreview` <sub>function</sub>

```ts
function useNamePreview()
```

Names in the prose: hover one for a quick read-only preview of its card,
Ctrl+click (Cmd+click on a Mac) to pin it as a floating card. A plain click
only places the cursor, so writing never pops cards open. A word of the
story's own languages shows its meaning, and Ctrl+click its dictionary.

- **Returns:** Handlers for the editor's host element, and the preview to render.

---

## src/features/editor/writingModeExtension.ts

[Source](../src/features/editor/writingModeExtension.ts)

TipTap extension behind focus and typewriter modes.

- Marks the top-level block holding the cursor with `is-current-block`. CSS
  fades the others only in focus mode with dimming on, so the decoration can
  always be present and toggling needs no editor update.
- Typewriter mode: after each change of text or cursor, scrolls the page so
  the cursor's line sits in the middle of the scroll area. Only while the
  editor has focus, so clicking around with the mouse doesn't jump the page.

### `centerCursor` <sub>function</sub>

```ts
function centerCursor(view: EditorView): number
```

Scroll the page so the cursor is vertically centered.
- **Returns:** how far it scrolled, in pixels (0 if nothing to do).

### `WritingMode` <sub>const</sub>

```ts
const WritingMode
```

The extension. Add it to the editor's `extensions`.

---

## src/features/editor/writingModeStore.ts

[Source](../src/features/editor/writingModeStore.ts)

### `useWritingModeStore` <sub>const</sub>

```ts
const useWritingModeStore
```

Focus mode, typewriter scrolling and paragraph dimming.

---

## src/features/encryption/EncryptionDialog.tsx

[Source](../src/features/encryption/EncryptionDialog.tsx)

### `EncryptionDialog` <sub>component</sub>

```ts
function EncryptionDialog()
```

File → Encryption…: encrypt the open project with a password (and a
recovery key), or, once it is, change the password, remember it on this
computer, or make the project plain again.

### `UnlockDialog` <sub>component</sub>

```ts
function UnlockDialog()
```

Asks for the password (or the recovery key) of an encrypted project being opened.

---

## src/features/encryption/encryptionStore.ts

[Source](../src/features/encryption/encryptionStore.ts)

Project encryption, opt-in (File → Encryption…): turning it on and off,
changing the password, unlocking a project as it opens, and remembering
its key on this computer (the OS keychain) when the writer asks.

Turning it on writes `encryption.json` first and then seals every file;
turning it off opens every file and then removes `encryption.json`. Either
way a project stopped half-way still opens (plain files read as they are).

### `useEncryptionStore` <sub>const</sub>

```ts
const useEncryptionStore
```

File → Encryption… and the Unlock dialog.

### `refreshEncryption` <sub>function</sub>

```ts
async function refreshEncryption(): Promise<void>
```

Look up whether the open project is encrypted, and whether its key is remembered.

### `encryptProject` <sub>function</sub>

```ts
async function encryptProject(password: string, recoveryKey: string): Promise<void>
```

Encrypt the open project (for a series, the whole series) with a password
and the recovery key the writer has kept.
@throws if it has no folder, is already encrypted, or the password won't do.

### `decryptProject` <sub>function</sub>

```ts
async function decryptProject(password: string): Promise<void>
```

Make the open project plain again.
@throws if the password is wrong.

### `changeProjectPassword` <sub>function</sub>

```ts
async function changeProjectPassword(current: string, next: string): Promise<void>
```

Change the open project's password (its recovery key still works).
@throws if the current password is wrong or the new one won't do.

### `setRemembered` <sub>function</sub>

```ts
async function setRemembered(remember: boolean): Promise<void>
```

Remember the open project's key on this computer, or forget it.

### `tryUnlock` <sub>function</sub>

```ts
async function tryUnlock(header: EncryptionHeader, secret: string, recovery: boolean, remember: boolean): Promise<ProjectKey | null>
```

Unlock a project being opened (the Unlock dialog's OK).
- `secret`: The password, or the recovery key when `recovery` is set.
- **Returns:** the key, or null when the secret is wrong.

---

## src/features/encryption/keyring.ts

[Source](../src/features/encryption/keyring.ts)

The keys of encrypted projects unlocked this session, by the folder their
`encryption.json` is in: a project's own folder, or a series' top folder
(one key for the world and every book). Kept in memory only.

The project repository asks this module for the key of any path it reads
or writes (`keyForPath`), and to unlock a project it's opening
(`requestUnlock`, answered by the Unlock dialog).

### `normalizePath` <sub>function</sub>

```ts
const normalizePath = (path: string) => …
```

A path with forward slashes and no slash at the end.

### `setRootKey` <sub>function</sub>

```ts
function setRootKey(root: string, key: ProjectKey | null): void
```

Keep a root folder's key (null forgets it).

### `keyForPath` <sub>function</sub>

```ts
function keyForPath(path: string): ProjectKey | null
```

The key of the root folder a path is in, if that root is unlocked.

### `keyForRoot` <sub>function</sub>

```ts
const keyForRoot = (root: string): ProjectKey | null => …
```

The key kept for exactly this root folder.

### `setActiveEncryption` <sub>function</sub>

```ts
function setActiveEncryption(value: typeof active): void
```

Set (or clear) the encryption of the project open now.

### `activeEncryption` <sub>function</sub>

```ts
const activeEncryption = () => …
```

The encryption of the project open now, if it's encrypted.

### `carriedKey` <sub>function</sub>

```ts
function carriedKey(project: { id: string; series?: { id: string } }): ProjectKey | null
```

The open project's key when `project` is that project moved or copied to
a new folder (Save as, made into a series, a new book of its series), so
the copy is encrypted too.

### `UnlockRequest` <sub>interface</sub>

```ts
interface UnlockRequest {
  /** The project's or series' folder name, to say which one. */
  name: string
  header: EncryptionHeader
}
```

What the Unlock dialog is asked.

### `setUnlockHandler` <sub>function</sub>

```ts
function setUnlockHandler(h: UnlockHandler | null): void
```

Register what asks the writer for a password (the Unlock dialog; tests use their own).

### `requestUnlock` <sub>function</sub>

```ts
function requestUnlock(request: UnlockRequest): Promise<ProjectKey | null>
```

Ask the writer to unlock a project being opened.
- **Returns:** its key, or null if they cancelled.

### `trackWrite` <sub>function</sub>

```ts
function trackWrite<T>(write: Promise<T>): Promise<T>
```

Note a project write in progress; resolves as it does.

### `writesSettled` <sub>function</sub>

```ts
async function writesSettled(): Promise<void>
```

Wait for every project write in progress. Turning encryption on or off
changes the key first and then waits, so no write still holding the old
choice lands after its files are rewritten.

### `clearKeyring` <sub>function</sub>

```ts
function clearKeyring(): void
```

Forget every key (tests).

---

## src/features/export/ExportDialog.tsx

[Source](../src/features/export/ExportDialog.tsx)

### `ExportDialog` <sub>component</sub>

```ts
function ExportDialog()
```

Export the manuscript: pick a format and chapters, then save the file.

---

## src/features/export/ExportOptions.tsx

[Source](../src/features/export/ExportOptions.tsx)

### `DocxLayout` <sub>component</sub>

```ts
function DocxLayout({ value, onChange, pdf = false }: { value: DocxOptions; onChange: (v: DocxOptions) => void; pdf?: boolean })
```

Page layout in the Export dialog (Word and PDF share it): two presets plus
each setting. `pdf` notes that PDF sets every font but Courier in Times.

### `PrintLayout` <sub>component</sub>

```ts
function PrintLayout({ value, onChange }: { value: PrintOptions; onChange: (v: PrintOptions) => void })
```

How a printed book is set, in the Export dialog. The margins follow from its size and how many pages it comes to.

### `MatterOptions` <sub>component</sub>

```ts
function MatterOptions({ value, onChange, project, cover }: { value: boolean; onChange: (v: boolean) => void; project: Project; cover: boolean })
```

The book's cover and the pages before and after the story, in the Export dialog. They're filled in in Book details.

### `CodexOptions` <sub>component</sub>

```ts
function CodexOptions({ part, value, onChange, project, chosen }: { part: CodexPart; value: BibleChoice; onChange: (v: BibleChoice) => void; project: Project; chosen: Id[] })
```

The codex part in the Export dialog: which kinds and details go in, and
how details that change over the story are shown.
- `chosen`: The chapters chosen, in book order (an appendix can hold only the entries in them).

---

## src/features/export/codexBible.ts

[Source](../src/features/export/codexBible.ts)

The codex as part of an export: a series bible on its own, or an appendix
after the book's chapters. Entries are grouped by kind (each kind a
back-matter chapter: "Characters", "Locations"…), sorted by name, with their
other names, summary, details and connections. Pure: a project in, chapters
out, so every writer (Word, PDF, EPUB, Markdown, text) prints it as it
prints the book.

Details can change as the story goes on (features/codex/facts.ts), and an
appendix is read by readers, so they're shown as they start, as they stand
at the end, or with every change listed (for the writer's own bible).

### `CodexPart` <sub>type</sub>

```ts
type CodexPart = 'none' | 'appendix' | 'only'
```

Where the codex goes in an export: left out, after the chapters, or on its own (a series bible).

### `FactsShown` <sub>type</sub>

```ts
type FactsShown = 'start' | 'end' | 'all'
```

How details that change over the story are shown: as they start, as they stand at the end, or with every change.

### `BibleOptions` <sub>interface</sub>

```ts
interface BibleOptions {
  /** Kinds to include; all of them when left out. */
  kinds?: CodexKind[]
  /** Details to leave out, by name (any case): "Secret". */
  leaveOut?: string[]
  facts: FactsShown
  /** The writer's notes on linked pairs go in too: for a bible of their own, never for readers. */
  pairNotes?: boolean
  /** Only entries mentioned in these chapters (an appendix to part of the book); every entry when left out. */
  chapterIds?: Id[]
  /** For `facts: 'end'`: the chapter whose end the details stand at; the book's last when left out. */
  endChapter?: Id
}
```

What goes into the codex part.

### `BibleChoice` <sub>interface</sub>

```ts
interface BibleChoice {
  /** Kinds to include; null for all. */
  kinds: CodexKind[] | null
  leaveOut: string[]
  facts: FactsShown
  /** An appendix holds only the entries that appear in the chosen chapters. */
  onlyAppearing: boolean
}
```

What the Export dialog asks about the codex part.

### `defaultBibleChoice` <sub>function</sub>

```ts
function defaultBibleChoice(part: CodexPart): BibleChoice
```

Where the codex part starts: an appendix (read by readers) shows details
as they start, leaves out the ones that give the story away and holds only
the entries in the chosen chapters; a bible on its own (the writer's) has
everything, every change listed.

### `bibleOptionsOf` <sub>function</sub>

```ts
function bibleOptionsOf(part: CodexPart, choice: BibleChoice, chosen: Id[]): BibleOptions
```

The builder's options from the dialog's choice, for the chapters chosen (in book order).

### `SPOILER_DETAILS` <sub>const</sub>

```ts
const SPOILER_DETAILS = ['Secret', 'Truth'] as const
```

The details an appendix leaves out unless the writer keeps them: the ones that give a story away.

### `bibleEntries` <sub>function</sub>

```ts
function bibleEntries(project: Project, options: Pick<BibleOptions, 'kinds' | 'chapterIds'>): CodexEntry[]
```

The entries the codex part holds, in kind and name order.

### `bibleDetails` <sub>function</sub>

```ts
function bibleDetails(project: Project, options: Pick<BibleOptions, 'kinds' | 'chapterIds'>): string[]
```

The details every included entry has between them (for the dialog's choice of what to leave out), in first-seen order.

### `bibleChapters` <sub>function</sub>

```ts
function bibleChapters(project: Project, options: BibleOptions): ManuscriptChapter[]
```

The codex part's chapters: one per kind that has entries, in the kinds'
own order (any kind the book no longer has last, as "Other").

### `bibleTitle` <sub>function</sub>

```ts
function bibleTitle(project: Pick<Project, 'title' | 'series'>): string
```

The series bible's title: the series' name (or the book's) and what it is.

### `bibleManuscript` <sub>function</sub>

```ts
function bibleManuscript(project: Project, options: BibleOptions, notes: NotePlacement = 'foot'): Manuscript
```

A series bible on its own: the codex, with a title page of its own.

---

## src/features/export/design/DesignOptions.tsx

[Source](../src/features/export/design/DesignOptions.tsx)

### `DesignOptions` <sub>component</sub>

```ts
function DesignOptions({ value, onChange, font, titles }: { value: BookDesign; onChange: (v: BookDesign) => void; font: BookFontId; titles: boolean })
```

How chapters look, in the Export dialog: a style, what it's made of, and a sample.

---

## src/features/export/design/bookDesign.ts

[Source](../src/features/export/design/bookDesign.ts)

How a book's chapters look, in print and as an e-book: a style (how titles
and first lines are set), whether chapters are numbered and open with a
drop cap, and the ornament at scene breaks. Picking a style brings its own
choices for the rest, each of which can then be changed. Remembered
between exports (localStorage).

### `ChapterStyleId` <sub>type</sub>

```ts
type ChapterStyleId = 'plain' | 'classic' | 'modern' | 'quiet' | 'storybook'
```

A chapter style.

### `HeadingType` <sub>interface</sub>

```ts
interface HeadingType {
  /** Size in print, in points. */
  size: number
  bold?: boolean
  italic?: boolean
  /** In capitals, spaced out. */
  caps?: boolean
  /** In an engraved face (Marcellus) rather than the book's own. */
  display?: boolean
}
```

How a line of a chapter's heading is set.

### `ChapterStyle` <sub>interface</sub>

```ts
interface ChapterStyle {
  id: ChapterStyleId
  label: string
  about: string
  align: 'center' | 'left'
  title: HeadingType
  number: HeadingType & { roman?: boolean }
  /** An ornament under the title. */
  under?: OrnamentId
  /** The first few words of a chapter are in small capitals. */
  leadIn: boolean
  /** What picking the style sets. */
  brings: Pick<BookDesign, 'numbers' | 'dropCaps' | 'ornament'>
}
```

What a style looks like.

### `BookDesign` <sub>interface</sub>

```ts
interface BookDesign {
  style: ChapterStyleId
  /** A number over each chapter's title (not over a prologue, or a title that has one). */
  numbers: boolean
  dropCaps: boolean
  /** At scene breaks. */
  ornament: OrnamentId
}
```

The choices made for a book.

### `CHAPTER_STYLES` <sub>const</sub>

```ts
const CHAPTER_STYLES: readonly ChapterStyle[]
```

The styles, in the order they're offered.

### `chapterStyle` <sub>function</sub>

```ts
const chapterStyle = (id: ChapterStyleId): ChapterStyle => …
```

A style by id.

### `designOf` <sub>function</sub>

```ts
const designOf = (style: ChapterStyleId): BookDesign => …
```

A style with everything it brings.

### `PLAIN_DESIGN` <sub>const</sub>

```ts
const PLAIN_DESIGN: BookDesign = designOf('plain')
```

The plain style: what's used until another is chosen.

### `roman` <sub>function</sub>

```ts
function roman(n: number): string
```

A number in Roman numerals (1 to 3999).

### `isCounted` <sub>function</sub>

```ts
const isCounted = (title: string) => …
```

Whether a chapter counts when chapters are numbered (a prologue doesn't).

### `numberOver` <sub>function</sub>

```ts
function numberOver(chapter: { title: string; number?: number; backMatter?: boolean }, design: BookDesign): string | null
```

The number to put over a chapter's title, or null for none.

### `readBookDesign` <sub>function</sub>

```ts
function readBookDesign(raw: unknown): BookDesign
```

A design read back, field by field: anything unknown is as its style has it.

### `loadBookDesign` <sub>function</sub>

```ts
function loadBookDesign(): BookDesign
```

The design used last time.

### `saveBookDesign` <sub>function</sub>

```ts
function saveBookDesign(design: BookDesign)
```

Remember the design for next time.

---

## src/features/export/design/epubDesign.ts

[Source](../src/features/export/design/epubDesign.ts)

A book's design as an e-book has it: the style sheet's rules, and the
markup of ornaments and first paragraphs. Sizes are in ems and nothing is
coloured, so the reader's own type size and night mode still work.

### `EPUB_DISPLAY_FONT` <sub>const</sub>

```ts
const EPUB_DISPLAY_FONT = 'Marcellus'
```

The font a design's titles use, when it isn't the reader's own.

### `designCss` <sub>function</sub>

```ts
function designCss(design: BookDesign): string
```

The rules a design adds to the e-book's style sheet; none for the plain one.

### `ornamentSvg` <sub>function</sub>

```ts
function ornamentSvg(id: OrnamentId): string
```

An ornament's drawing, in the colour of the text around it; '' for asterisks.

---

## src/features/export/design/opening.ts

[Source](../src/features/export/design/opening.ts)

### `Opening` <sub>interface</sub>

```ts
interface Opening {
  /** The letter to drop, with the quote or bracket before it; null for no drop cap. */
  cap: { mark: string; letter: string; italic?: boolean } | null
  /** The first few words (less the dropped letter), for small capitals; '' for none. */
  lead: string
  /** The style of the text the cap and lead came from. */
  style: { bold?: boolean; italic?: boolean }
  /** Everything after them. */
  rest: Inline[]
}
```

A chapter's first paragraph, taken apart to be set specially.

### `openingOf` <sub>function</sub>

```ts
function openingOf(inlines: Inline[], want: { dropCap: boolean; leadIn: boolean }): Opening | null
```

Take a chapter's first paragraph apart: the letter to drop and the words
to set in small capitals, which stop where a clause or a style does. Null
when it doesn't begin with a word ("…and then", a note), so it's set as
it is.

---

## src/features/export/design/ornaments.ts

[Source](../src/features/export/design/ornaments.ts)

### `OrnamentId` <sub>type</sub>

```ts
type OrnamentId = 'asterisks' | 'dots' | 'diamonds' | 'rule' | 'star' | 'moon' | 'leaves' | 'flourish'
```

An ornament, or `asterisks` for a plain "* * *" in the book's own typeface.

### `Ornament` <sub>interface</sub>

```ts
interface Ornament {
  path: string
  /** Half its width and half its height, in the path's units. */
  halfWidth: number
  halfHeight: number
  scale: number
}
```

One drawn ornament: an SVG path, how far it reaches from its middle, and its scale (type sizes per unit).

### `ORNAMENTS` <sub>const</sub>

```ts
const ORNAMENTS: readonly { id: OrnamentId; label: string }[]
```

The ornaments, in the order they're offered.

### `drawnOrnament` <sub>function</sub>

```ts
const drawnOrnament = (id: OrnamentId): Ornament | null => …
```

An ornament's drawing, or null for asterisks.

### `ornamentBox` <sub>function</sub>

```ts
function ornamentBox({ halfWidth, halfHeight, scale }: Ornament)
```

An ornament's box for an SVG's `viewBox`, and its size in ems.

---

## src/features/export/exportDialogStore.ts

[Source](../src/features/export/exportDialogStore.ts)

### `useExportDialogStore` <sub>const</sub>

```ts
const useExportDialogStore
```

Whether the Export dialog is open.

---

## src/features/export/formats.ts

[Source](../src/features/export/formats.ts)

### `ExportFormatId` <sub>type</sub>

```ts
type ExportFormatId = 'docx' | 'pdf' | 'print' | 'epub' | 'markdown' | 'text'
```

Identifier of an export format.

### `ExportFormat` <sub>interface</sub>

```ts
interface ExportFormat {
  id: ExportFormatId
  label: string
  /** File extension without the dot (for save-dialog filters). */
  extension: string
  description: string
  /** Produce the file. Writers are imported on demand to keep startup light. */
  write: (m: Manuscript, options: ExportOptions) => Promise<ExportFile>
}
```

An export format offered in the Export dialog.

### `EXPORT_FORMATS` <sub>const</sub>

```ts
const EXPORT_FORMATS: ExportFormat[]
```

All export formats, in the order the dialog lists them.

---

## src/features/export/manuscript.ts

[Source](../src/features/export/manuscript.ts)

The format-neutral manuscript every exporter writes from.

TipTap JSON is converted once into a small, explicit block/inline model, so
each writer (Markdown, text, DOCX, EPUB) only handles a handful of cases and
none of them has to know TipTap's node names.

### `Inline` <sub>type</sub>

```ts
type Inline =
  | { kind: 'text'; text: string; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; code?: boolean }
  | { kind: 'break' }
  /** A note's marker: `n` is its number in the chapter, its text `ManuscriptChapter.notes[n - 1]`. */
  | { kind: 'note'; n: number }
```

A run of text with formatting, a line break inside a paragraph, or a note's marker.

### `Block` <sub>type</sub>

```ts
type Block =
  | { kind: 'paragraph'; inlines: Inline[] }
  | { kind: 'heading'; level: number; inlines: Inline[] }
  | { kind: 'quote'; blocks: Block[] }
  | { kind: 'list'; ordered: boolean; items: Block[][] }
  | { kind: 'code'; text: string }
  /** Scene break (a horizontal rule in the editor). */
  | { kind: 'sceneBreak' }
  | PictureBlock
  /** What follows starts at the top of a page. */
  | { kind: 'pageBreak' }
```

A block-level element of a chapter.

### `PictureBlock` <sub>type</sub>

```ts
type PictureBlock = { kind: 'picture' } & PictureInfo
```

A picture among the paragraphs.

### `ManuscriptChapter` <sub>interface</sub>

```ts
interface ManuscriptChapter {
  /** The chapter's id in the project (to find it again, e.g. from a reader's comments). */
  id?: Id
  title: string
  /** Which chapter of the book it is, from 1 (a prologue and the like aren't counted). */
  number?: number
  /** The part that begins with this chapter: its name goes on a page of its own before it, when titles are shown. */
  startsPart?: string
  blocks: Block[]
  /** The chapter's notes in order: note `n` is `notes[n - 1]`. */
  notes: string[]
  /** Back matter after the story (the codex appendix): always under its title, whatever `includeTitles` says. */
  backMatter?: boolean
}
```

One exported chapter.

### `NotePlacement` <sub>type</sub>

```ts
type NotePlacement = 'foot' | 'chapter' | 'book'
```

Where notes go: `foot` at the foot of the page they're on (Word and PDF;
pop-up notes in EPUB; under the chapter in Markdown and text), `chapter`
after each chapter, `book` together at the end of the book.

### `Manuscript` <sub>interface</sub>

```ts
interface Manuscript {
  title: string
  author: string
  /** Show part and chapter titles as headings. */
  includeTitles: boolean
  chapters: ManuscriptChapter[]
  /** The book's own details and pages, for a finished book. */
  matter?: Matter
  /** Words in the included chapters (from the chapters' own counts). */
  wordCount: number
  /** Where the notes go. */
  notes: NotePlacement
  /** The pictures' data (data URLs), by id. */
  images?: Record<Id, string>
}
```

Everything an exporter needs.

### `ManuscriptOptions` <sub>interface</sub>

```ts
interface ManuscriptOptions {
  /** Chapters to include, in manuscript order. Defaults to all. */
  chapterIds?: Id[]
  includeTitles?: boolean
  /** Where notes go; at the foot of the page unless chosen. */
  notes?: NotePlacement
  /** Bring the book's details and its pages before and after the story; not unless asked. */
  matter?: boolean
}
```

Export choices from the dialog.

### `blocksOf` <sub>function</sub>

```ts
function blocksOf(nodes: JSONContent[] = [], notes: string[] = []): Block[]
```

Convert TipTap block nodes. Unknown node types keep their text as a
paragraph. Notes found on the way are added to `notes` (in reading order),
and their markers numbered to match.

### `buildManuscript` <sub>function</sub>

```ts
function buildManuscript(project: Project, options: ManuscriptOptions = {}): Manuscript
```

Build the manuscript for export from a project.

### `chapterBookmark` <sub>function</sub>

```ts
const chapterBookmark = (id: string) => …
```

The bookmark a chapter's title carries in a readers' copy (writers/docx.ts), from its id: `iw_<id>`.

### `inlineText` <sub>function</sub>

```ts
function inlineText(inlines: Inline[]): string
```

Plain text of inlines (breaks become newlines, notes their number in brackets: "[2]").

### `picturesIn` <sub>function</sub>

```ts
function picturesIn(m: Pick<Manuscript, 'chapters'>): PictureBlock[]
```

Every picture in the chapters, in order.

### `platesBefore` <sub>function</sub>

```ts
function platesBefore(blocks: Block[]): number
```

How many of a chapter's first blocks are full-page pictures: they go before its title, so a map can face it.

### `wordsOnly` <sub>function</sub>

```ts
function wordsOnly(m: Manuscript): Manuscript
```

The manuscript without its pictures and new pages: words only, as an agent or an editor wants it.

### `leftOutPictures` <sub>function</sub>

```ts
function leftOutPictures(m: Manuscript, why: string): string[]
```

What to say about pictures a file leaves out, as its warnings.

### `missingPictures` <sub>function</sub>

```ts
function missingPictures(m: Manuscript): string[]
```

What to say about pictures whose files are gone, as warnings.

### `hasNotes` <sub>function</sub>

```ts
const hasNotes = (m: Manuscript) => …
```

Whether any chapter has a note.

### `notesBefore` <sub>function</sub>

```ts
function notesBefore(m: Manuscript): number[]
```

For notes numbered through the whole book (at the foot of the page in Word
and PDF, as Word numbers them): how many notes come before each chapter.
Chapter `c`'s note `n` is number `before[c] + n`.

### `textBlocks` <sub>function</sub>

```ts
const textBlocks = (text: string): Extract<Block, { kind: 'paragraph' }>[] => …
```

Plain text as blocks: a blank line starts a paragraph, and other line ends are kept.

### `ExportFile` <sub>interface</sub>

```ts
interface ExportFile {
  /** Suggested file name, e.g. `The Ember Lantern.docx`. */
  fileName: string
  mime: string
  data: Uint8Array | string
  /** A sentence on what was made, worth knowing even when all went well (how many pages). */
  summary?: string
  /** Things the writer should know about the result (e.g. characters a format can't show). */
  warnings?: string[]
}
```

The file an exporter produced.

---

## src/features/export/options.ts

[Source](../src/features/export/options.ts)

Export settings beyond the manuscript itself: Word page layout, the EPUB
cover and where notes go. Word settings and the note placement are
remembered between exports (localStorage); the cover is the project's own
(features/bookDetails).

### `PageSize` <sub>type</sub>

```ts
type PageSize = 'letter' | 'a4'
```

Page sizes offered for Word export.

### `DOCX_FONTS` <sub>const</sub>

```ts
const DOCX_FONTS = ['Times New Roman', 'Courier New', 'Garamond', 'Georgia', 'Cambria'] as const
```

Fonts offered for Word export. All ship with Windows and macOS.

### `DocxFont` <sub>type</sub>

```ts
type DocxFont = (typeof DOCX_FONTS)[number]
```

A font from {@link DOCX_FONTS}.

### `DocxOptions` <sub>interface</sub>

```ts
interface DocxOptions {
  pageSize: PageSize
  font: DocxFont
  /** Line spacing as a multiple: 1, 1.5 or 2. */
  lineSpacing: 1 | 1.5 | 2
  /** "Surname / TITLE / page" at the top right of every page but the first. */
  header: boolean
  /** "about 74,000 words" on the title page, as agents and editors expect. */
  wordCountOnTitle: boolean
  /** With the pictures and new pages from Layout; a manuscript for an agent goes without. */
  pictures: boolean
}
```

Word layout settings.

### `CoverImage` <sub>interface</sub>

```ts
interface CoverImage {
  mime: 'image/jpeg' | 'image/png'
  bytes: Uint8Array
}
```

An image for the EPUB cover.

### `EpubOptions` <sub>interface</sub>

```ts
interface EpubOptions {
  cover?: CoverImage
  /** The files of the titles' font, for a design that has one: each with the characters it's for. */
  displayFonts?: { name: string; bytes: Uint8Array; range: string }[]
}
```

EPUB settings.

### `ExportOptions` <sub>interface</sub>

```ts
interface ExportOptions {
  docx: DocxOptions
  epub: EpubOptions
  print: PrintOptions
  /** How chapters look (a printed book and an e-book). */
  design: BookDesign
}
```

Everything a writer may read besides the manuscript.

### `READING_COPY` <sub>const</sub>

```ts
const READING_COPY: DocxOptions
```

A comfortable reading copy: the defaults.

### `STANDARD_MANUSCRIPT` <sub>const</sub>

```ts
const STANDARD_MANUSCRIPT: DocxOptions
```

Standard manuscript format, the usual layout for submissions: 12 pt Times,
double spaced, header on every page, word count on the title page.

### `loadDocxOptions` <sub>function</sub>

```ts
function loadDocxOptions(): DocxOptions
```

The Word settings used last time, or the reading-copy defaults.

### `saveDocxOptions` <sub>function</sub>

```ts
function saveDocxOptions(options: DocxOptions)
```

Remember the Word settings for next time.

### `loadNotePlacement` <sub>function</sub>

```ts
function loadNotePlacement(): NotePlacement
```

Where notes went last time; at the foot of the page at first.

### `saveNotePlacement` <sub>function</sub>

```ts
function saveNotePlacement(placement: NotePlacement)
```

Remember where notes go for next time.

### `notePlacements` <sub>function</sub>

```ts
function notePlacements(format: ExportFormatId): { value: NotePlacement; label: string }[]
```

The note placements a format offers, labelled for it. Markdown and text
have no pages, so no foot of the page: their notes go after the chapter.

### `placementFor` <sub>function</sub>

```ts
const placementFor = (format: ExportFormatId, chosen: NotePlacement): NotePlacement => …
```

The placement used for a format: the chosen one, or after the chapter where the foot of the page isn't offered.

### `approximateWords` <sub>function</sub>

```ts
function approximateWords(words: number): number
```

A word count rounded the way manuscripts state it: to the nearest 100
under 10,000 words, otherwise to the nearest 1,000. Never rounds a non-empty
manuscript down to 0; an empty one stays 0 (writers then leave the line out).

### `headerText` <sub>function</sub>

```ts
function headerText(title: string, author: string): string
```

The running header text (Word and PDF) before the page number: "Surname / TITLE / ".
Long titles are cut to their first few words, as manuscript headers usually are.

### `imageMime` <sub>function</sub>

```ts
function imageMime(bytes: Uint8Array): CoverImage['mime'] | null
```

The image type of `bytes`, from its first bytes (not the file name).

---

## src/features/export/presets.ts

[Source](../src/features/export/presets.ts)

Export presets: the Export dialog's settings (format, page layout, chapter
titles, notes, the codex) under a name, so a usual export is one choice.
Four come with Inkwell (a submission, an e-book, a print proof, a paperback); the
writer can save their own, kept on this computer (localStorage) for every
book. Which chapters to export and the EPUB cover aren't part of a preset.

### `ExportSettings` <sub>interface</sub>

```ts
interface ExportSettings {
  format: ExportFormatId
  /** Page layout (Word and PDF). */
  docx: DocxOptions
  /** The printed book's size and setting. */
  print: PrintOptions
  /** How chapters look (a printed book and an e-book). */
  design: BookDesign
  includeTitles: boolean
  /** The pages before and after the story (a printed book and an e-book). */
  matter: boolean
  notes: NotePlacement
  codex: CodexPart
  /** What goes in the codex part (when there is one). */
  bible: BibleChoice
}
```

The Export dialog's settings a preset holds.

### `ExportPreset` <sub>interface</sub>

```ts
interface ExportPreset {
  id: string
  name: string
  /** A sentence on what it's for (built-in ones). */
  description?: string
  settings: ExportSettings
  /** Comes with Inkwell (can't be deleted). */
  builtin?: true
}
```

A named set of export settings.

### `BUILTIN_PRESETS` <sub>const</sub>

```ts
const BUILTIN_PRESETS: readonly ExportPreset[]
```

The presets that come with Inkwell, in the order they're offered.

### `hasDesign` <sub>function</sub>

```ts
const hasDesign = (format: ExportFormatId) => …
```

Whether a format shows the book's design.

### `sameSettings` <sub>function</sub>

```ts
function sameSettings(a: ExportSettings, b: ExportSettings): boolean
```

Whether two settings export the same way (the parts a format doesn't use don't count).

### `presetOf` <sub>function</sub>

```ts
function presetOf(settings: ExportSettings, presets: readonly ExportPreset[]): ExportPreset | null
```

The preset the settings are, if any (built-in ones first).

### `presetNameProblem` <sub>function</sub>

```ts
function presetNameProblem(name: string, presets: readonly ExportPreset[]): string | null
```

Why a name can't be used for a new preset, or null. Names are new among all presets (any case).

### `newPreset` <sub>function</sub>

```ts
function newPreset(name: string, settings: ExportSettings): ExportPreset
```

A preset of the writer's own.

### `loadOwnPresets` <sub>function</sub>

```ts
function loadOwnPresets(): ExportPreset[]
```

The writer's own presets, in the order they were saved.

### `saveOwnPresets` <sub>function</sub>

```ts
function saveOwnPresets(presets: ExportPreset[]): void
```

Keep the writer's own presets.

---

## src/features/export/preview/EbookPreview.tsx

[Source](../src/features/export/preview/EbookPreview.tsx)

### `EbookPreview` <sub>component</sub>

```ts
function EbookPreview({ epub, onClose }: { epub: Uint8Array; onClose: () => void })
```

An e-book as a reader might show it: a page to a screen, on a screen and at a text size of your choice.

---

## src/features/export/preview/PageBar.tsx

[Source](../src/features/export/preview/PageBar.tsx)

### `PageBar` <sub>component</sub>

```ts
function PageBar({ page, count, facing = false, starts, onPage, tools }: PageBarProps)
```

Over a book's pages: going to a chapter or a page, and turning them.

---

## src/features/export/preview/PageCanvas.tsx

[Source](../src/features/export/preview/PageCanvas.tsx)

### `PageCanvas` <sub>component</sub>

```ts
function PageCanvas({ book, page, width, pictures }: { book: PrintBook; page: number; width: number; pictures: LoadedPictures })
```

One page of a print book, `width` pixels across.

---

## src/features/export/preview/PreviewWindow.tsx

[Source](../src/features/export/preview/PreviewWindow.tsx)

### `PreviewWindow` <sub>component</sub>

```ts
function PreviewWindow({ page, count, facing = false, starts, onPage, onClose, tools, note, children }: PreviewWindowProps)
```

The preview's window: the open pages, turning them (buttons or arrow keys), and going to a page or chapter.

---

## src/features/export/preview/PrintPreview.tsx

[Source](../src/features/export/preview/PrintPreview.tsx)

### `PrintPreview` <sub>component</sub>

```ts
function PrintPreview({ book, onClose }: { book: PrintBook; onClose: () => void })
```

A print book, two pages at a time as it lies open, or one large page to look at closely.

---

## src/features/export/preview/drawPage.ts

[Source](../src/features/export/preview/drawPage.ts)

Draws a printed book's page on a canvas from the shapes of the very glyphs
the PDF embeds, each where the PDF has it, so the browser's own text
drawing never gets a say.

### `PAPER` <sub>const</sub>

```ts
const PAPER = '#ffffff'
```

The paper's color, whatever the skin.

### `LoadedPictures` <sub>type</sub>

```ts
type LoadedPictures = ReadonlyMap<string, HTMLImageElement>
```

Pictures ready to draw, by id.

### `drawPage` <sub>function</sub>

```ts
function drawPage(canvas: HTMLCanvasElement, book: PrintBook, index: number, scale: number, pictures: LoadedPictures)
```

Draw page `index` (from 0), `scale` canvas pixels to the point. Sets the canvas's size. A picture not in `pictures` is a grey box.

---

## src/features/export/preview/readEbook.ts

[Source](../src/features/export/preview/readEbook.ts)

An exported e-book as one web page, for the preview. It's read back from
the finished .epub, in the file's own reading order and with its own style
sheet, and set in columns the size of a screen: each column is a page.

### `SCREENS` <sub>const</sub>

```ts
const SCREENS
```

The screens an e-book can be previewed on, in CSS pixels.

### `Screen` <sub>type</sub>

```ts
type Screen = (typeof SCREENS)[number]
```

A screen.

### `READING_SIZES` <sub>const</sub>

```ts
const READING_SIZES
```

Type sizes a reader might choose, in pixels.

### `EbookPreview` <sub>interface</sub>

```ts
interface EbookPreview {
  /** What each file in reading order is called. The nth is the document's nth `section`. */
  names: string[]
  /** Each file's id in the book: `ch1` is the first chapter's. */
  ids: string[]
  /** Every file's contents, one `section` each. */
  body: string
  css: string
}
```

An e-book taken apart for showing.

### `readEbook` <sub>function</sub>

```ts
function readEbook(epub: Uint8Array): EbookPreview
```

Read an .epub made by `toEpub`. Its pictures and fonts are written into the page itself.

### `ebookDocument` <sub>function</sub>

```ts
function ebookDocument({ body, css }: EbookPreview, { width, height, edge }: Screen): string
```

The page the preview's frame shows: the e-book in columns, one to a screen, so pages are a screen's width apart.

---

## src/features/export/preview/spreads.ts

[Source](../src/features/export/preview/spreads.ts)

### `pagesShowing` <sub>function</sub>

```ts
function pagesShowing(page: number, count: number, facing: boolean): (number | null)[]
```

The pages showing with `page` open: left then right, null where there's no page. One entry when pages show singly.

### `turned` <sub>function</sub>

```ts
function turned(page: number, count: number, facing: boolean, by: 1 | -1): number | null
```

The page to open when turning forward (1) or back (-1), or null at either end of the book.

### `startedBy` <sub>function</sub>

```ts
function startedBy(starts: readonly { page: number }[], page: number): number
```

The last thing that starts on or before a page: what the page is in. -1 before the first.

### `Paging` <sub>interface</sub>

```ts
interface Paging {
  count: number
  starts: readonly { page: number }[]
}
```

A book's pages, and where its chapters start.

### `samePlace` <sub>function</sub>

```ts
function samePlace(page: number, from: Paging, to: Paging): number
```

The page for the same place once the pages have changed: as far through the same chapter as before.

---

## src/features/export/preview/useEbookPages.tsx

[Source](../src/features/export/preview/useEbookPages.tsx)

### `useEbookPages` <sub>function</sub>

```ts
function useEbookPages(epub: Uint8Array, stage: RefObject<HTMLElement | null>, { onLoad, showing }: { onLoad?: (doc: Document) => void; showing?: string } = {})
```

An e-book as a reader might show it: a page to a screen, on a screen and at
a text size of the viewer's choice.
- `stage`: The element the screen is shown in.
- `onLoad`: Gets the document each time it has been loaded.
- `showing`: The id of something in the book to open at, when it has loaded.

---

## src/features/export/preview/usePageKeys.ts

[Source](../src/features/export/preview/usePageKeys.ts)

### `usePageKeys` <sub>function</sub>

```ts
function usePageKeys({ page, count, facing, onPage }: Turning, listening: () => boolean): void
```

Arrow keys, Page Up and Down, Home and End turn pages, wherever focus is
(a click on a page leaves it nowhere) but in a field or a menu.
- `listening`: Whether these pages have the keyboard now.

---

## src/features/export/preview/usePictures.ts

[Source](../src/features/export/preview/usePictures.ts)

### `usePictures` <sub>function</sub>

```ts
function usePictures(images: Record<string, string> | undefined): LoadedPictures
```

Pictures (data URLs by id) made ready to draw. Each appears once it's loaded.

---

## src/features/export/preview/useStageSize.ts

[Source](../src/features/export/preview/useStageSize.ts)

### `useStageSize` <sub>function</sub>

```ts
function useStageSize(stage: RefObject<HTMLElement | null>)
```

The room there is for the pages, in pixels, kept up to date as the window changes.

---

## src/features/export/print/bookFonts.ts

[Source](../src/features/export/print/bookFonts.ts)

The typefaces a printed book can be set in, and setting text in them:
which file of a typeface has each character (they come split by alphabet),
and the glyphs, kerning and ligatures of each word. All are under
the SIL Open Font License, which allows embedding them in a book.

### `FontFiles` <sub>type</sub>

```ts
type FontFiles = (family: string, name: string) => Promise<Uint8Array | null>
```

Gets one of the app's font files by name ("literata-latin-400-normal"), or null when there isn't one.

### `appFontFiles` <sub>function</sub>

```ts
const appFontFiles = async (family, name) => …
```

The font files that ship with the app.

### `FaceStyle` <sub>interface</sub>

```ts
interface FaceStyle {
  bold?: boolean
  italic?: boolean
  mono?: boolean
  display?: boolean
  /** Extra space after every letter, as a share of the font size. */
  track?: number
}
```

A style text can be in.

### `Face` <sub>interface</sub>

```ts
interface Face {
  /** Its name in the PDF ("EBGaramond-BoldItalic"). */
  name: string
  font: TrueType
}
```

One font file in use.

### `SetGlyph` <sub>interface</sub>

```ts
interface SetGlyph {
  face: Face
  glyph: number
  text: string
  /** The glyph's own width. */
  width: number
  /** Space added after it (kerning). */
  after: number
}
```

One glyph to draw: from which file, the text it stands for, and its width with kerning, as a share of the font size.

### `TypeSetter` <sub>interface</sub>

```ts
interface TypeSetter {
  /** A word (or any text) as glyphs, kerned. */
  set: (text: string, style: FaceStyle) => readonly SetGlyph[]
  /** Its width, as a share of the font size. */
  width: (text: string, style: FaceStyle) => number
  /** How tall its capitals are, as a share of the font size. */
  capHeight: (style: FaceStyle) => number
  /** Characters no face could draw: they come out as "?". */
  missing: Set<string>
}
```

The faces of a book, ready to set any of its text.

### `typeSetter` <sub>function</sub>

```ts
async function typeSetter(font: BookFontId, texts: Iterable<{ text: string; style: FaceStyle }>, files: FontFiles = appFontFiles): Promise<TypeSetter>
```

Load the faces a text needs: the chosen typeface in each style used, more
of its alphabets where the text has them, and Literata (which knows the
most) for characters the typeface lacks.

---

## src/features/export/print/embedFace.ts

[Source](../src/features/export/print/embedFace.ts)

Putting a typeface inside a PDF and drawing with it. The whole file goes
in (they're small: each holds one alphabet), and text is written as glyph
numbers, with a table back to characters so it can be searched and copied.

### `EmbeddedFaces` <sub>class</sub>

```ts
class EmbeddedFaces
```

The faces used in one PDF.

---

## src/features/export/print/pdfPictures.ts

[Source](../src/features/export/print/pdfPictures.ts)

Pictures in a PDF, drawn where the page engine put them.

### `covering` <sub>function</sub>

```ts
function covering(picture: { w: number; h: number }, page: { width: number; height: number })
```

Where a full picture goes to cover a page, from the page's corner: as large as it must be, with what's over cut off evenly.

### `drawPictures` <sub>function</sub>

```ts
async function drawPictures(
  doc: PDFDocument,
  pages: PDFPage[],
  pictures: readonly PlacedPicture[],
  images: Record<string, string> | undefined,
  sheet: { width: number; height: number },
  at: (page: number) => { x: number; y: number } = () => ({ x: 0, y: 0 }),
  change: (dataUrl: string) => string | Promise<string> = (d) => d,
): Promise<void>
```

Draw pictures on a PDF's pages. Each picture's data goes in once, however
often it's used; one without data is left blank.
- `sheet`: The size of the PDF's pages; a full picture covers all of it.
- `at`: Moves a page's pictures by this much (a book with bleed has its pages a little in from the sheet's corner).
- `change`: What to do to a picture's data first (take its color out).

---

## src/features/export/print/printBook.ts

[Source](../src/features/export/print/printBook.ts)

A printed book's pages, set but not yet drawn: every glyph, line and
ornament in its place. The PDF (printPdf.ts) and the preview
(preview/drawPage.ts) draw the same ones, so what's previewed is what's
printed.

### `PlacedGlyphs` <sub>interface</sub>

```ts
interface PlacedGlyphs {
  /** 0-based page index. */
  page: number
  x: number
  baseline: number
  size: number
  /** Added to every space, to stretch a justified line. */
  spacing: number
  glyphs: readonly SetGlyph[]
}
```

Glyphs in a row, ready to draw. Points, from the top left of the page.

### `PlacedLine` <sub>interface</sub>

```ts
interface PlacedLine extends PlacedRule {
  thickness: number
}
```

A line to draw: under or through text, or over footnotes. `y` is its middle, from the top.

### `PrintBook` <sub>interface</sub>

```ts
interface PrintBook {
  width: number
  height: number
  /** Always even: both sides of every leaf. */
  pageCount: number
  text: PlacedGlyphs[]
  lines: PlacedLine[]
  ornaments: PlacedOrnament[]
  pictures: PlacedPicture[]
  /** The pictures' data, by id. */
  images: Record<string, string>
  /** Whether pictures are printed in shades of grey. */
  gray: boolean
  /** How far pictures run past the page's edge, to be trimmed off with it: none unless one fills a page. */
  bleed: number
  /** Where each block of the chapters is, and the pages the writer started. */
  blocks: PlacedBlock[]
  marks: LaidOut['marks']
  /** Where each chapter and page of its own begins. */
  starts: PageStart[]
  /** The page count and margin, in a sentence or two. */
  summary: string
  warnings: string[]
}
```

A book, page by page.

### `PRINT_DOTS` <sub>const</sub>

```ts
const PRINT_DOTS = 300
```

Dots to the inch a picture needs to print sharp.

### `dotsPerInch` <sub>function</sub>

```ts
function dotsPerInch({ w, h, width, height, full }: Pick<PlacedPicture, 'w' | 'h' | 'width' | 'height' | 'full'>): number
```

How many of a picture's own dots go to an inch where it's placed.

### `setPrintBook` <sub>function</sub>

```ts
async function setPrintBook(m: Manuscript, options: PrintOptions, design: BookDesign = PLAIN_DESIGN, files: FontFiles = appFontFiles): Promise<PrintBook>
```

Set a manuscript as the pages of a book.

---

## src/features/export/print/printOptions.ts

[Source](../src/features/export/print/printOptions.ts)

### `BookFontId` <sub>type</sub>

```ts
type BookFontId = 'eb-garamond' | 'literata' | 'atkinson-hyperlegible'
```

A typeface offered for print.

### `BOOK_FONTS` <sub>const</sub>

```ts
const BOOK_FONTS: readonly { id: BookFontId; label: string }[]
```

The typefaces for print, in the order they're offered.

### `TRIM_SIZES` <sub>const</sub>

```ts
const TRIM_SIZES
```

The sizes a book can be cut to: ones Amazon KDP and most printers take for a paperback in black.

### `TrimId` <sub>type</sub>

```ts
type TrimId = (typeof TRIM_SIZES)[number]['id']
```

A size a book can be cut to.

### `PRINT_SIZES` <sub>const</sub>

```ts
const PRINT_SIZES = [10, 10.5, 11, 11.5, 12, 13, 14, 16] as const
```

Type sizes offered, in points.

### `PRINT_LEADING` <sub>const</sub>

```ts
const PRINT_LEADING
```

Line spacings offered: from one line to the next, as a multiple of the type size.

### `PrintOptions` <sub>interface</sub>

```ts
interface PrintOptions {
  trim: TrimId
  font: BookFontId
  /** Type size, in points. */
  size: (typeof PRINT_SIZES)[number]
  leading: (typeof PRINT_LEADING)[number]['value']
  /** Lines reach both margins. */
  justify: boolean
  /** Every chapter starts on a right-hand page, not just the first. */
  chaptersOnRight: boolean
  /** The author's name over left-hand pages and the title over right-hand ones. */
  runningHeads: boolean
  /** Pictures as they are, or in shades of grey for a book printed in black. */
  pictures: 'color' | 'gray'
}
```

The print settings.

### `PRINT_DEFAULTS` <sub>const</sub>

```ts
const PRINT_DEFAULTS: PrintOptions
```

What a novel is most often set like.

### `trimSize` <sub>function</sub>

```ts
const trimSize = (id: TrimId) => …
```

A trim size by id.

### `KDP_PAGES` <sub>const</sub>

```ts
const KDP_PAGES = { min: 24, max: 828 }
```

The fewest and most pages Amazon KDP prints as a paperback in black on white.

### `insideMargin` <sub>function</sub>

```ts
const insideMargin = (pages: number) => …
```

The inside margin for a number of pages, in points: a quarter inch more than the least allowed, so nothing disappears into the spine.

### `outerMargins` <sub>function</sub>

```ts
const outerMargins = (width: number) => …
```

The other three margins for a page width, in points.

### `readPrintOptions` <sub>function</sub>

```ts
function readPrintOptions(raw: unknown): PrintOptions
```

Print settings read back, field by field: anything unknown takes the usual value.

### `loadPrintOptions` <sub>function</sub>

```ts
function loadPrintOptions(): PrintOptions
```

The print settings used last time.

### `savePrintOptions` <sub>function</sub>

```ts
function savePrintOptions(options: PrintOptions)
```

Remember the print settings for next time.

---

## src/features/export/print/printPdf.ts

[Source](../src/features/export/print/printPdf.ts)

The print-book exporter: the inside of a paperback, ready to send to a
printer. Pages are the size of the trimmed book, margins mirror and widen
with its thickness, chapters start on the right, and every font is
embedded. printBook.ts sets the pages; this draws them. Loaded on demand by
the export dialog.

### `toPrintPdf` <sub>function</sub>

```ts
async function toPrintPdf(m: Manuscript, options: PrintOptions, design: BookDesign = PLAIN_DESIGN, files: FontFiles = appFontFiles, gray: (dataUrl: string) => Promise<string> = toGray): Promise<ExportFile>
```

Build the PDF of a printed book's pages. (`files` and `gray` are for tests: the fonts, and what takes a picture's color out.)

---

## src/features/export/print/truetype.ts

[Source](../src/features/export/print/truetype.ts)

Reading a TrueType font well enough to set a book in it and embed it in a
PDF: unpacking the .woff files the app ships, which glyph draws a
character, its shape, how wide it is, kerning between pairs and the usual
ligatures (fi, fl). Nothing else is needed from a font, so there's no font library.

### `TrueType` <sub>interface</sub>

```ts
interface TrueType {
  unitsPerEm: number
  /** Bounding box, heights and slant, for the PDF's description of the font. */
  box: [number, number, number, number]
  ascent: number
  descent: number
  capHeight: number
  italicAngle: number
  /** The glyph for a code point; undefined when the font hasn't got one. */
  glyph: (codePoint: number) => number | undefined
  /** A glyph's width, in font units. */
  advance: (glyph: number) => number
  /** Space added between two glyphs (usually negative), in font units. */
  kern: (left: number, right: number) => number
  /** The longest ligature these glyphs start with: its glyph and how many it takes the place of. */
  ligature: (glyphs: readonly number[], at: number) => { glyph: number; count: number } | null
  /** A glyph's shape as an SVG path in font units, with up being positive; '' for a space. */
  outline: (glyph: number) => string
  /** The font as a plain .ttf, with only the tables a PDF needs. */
  file: Uint8Array
}
```

What's needed from one font file.

### `readWoff` <sub>function</sub>

```ts
function readWoff(woff: Uint8Array, script = 'latn'): TrueType
```

Read a .woff font. `script` ('latn', 'grek', 'cyrl') picks whose kerning and ligatures apply.

---

## src/features/export/writers/docx.ts

[Source](../src/features/export/writers/docx.ts)

Word (.docx) exporter, using the `docx` library. Loaded on demand by the
export dialog because the library is large.

Layout follows common manuscript conventions: a title page, each chapter
starting on a new page, 12 pt text, 1-inch margins, first-line indents, and
centered "* * *" scene breaks. Page size, font, line spacing, the running
header and the title-page word count come from {@link DocxOptions}. A part
has a page of its own before its first chapter, in Word's Title style.

Notes at the foot of the page are Word's own footnotes, numbered through
the book as Word numbers them. As endnotes they're written out: "Notes"
after each chapter, or a Notes section at the end, numbered per chapter
as in the editor, with superscript numbers in the text.

Pictures and new pages are left out unless the options ask for them:
agents and editors want words.

### `DocxExtras` <sub>interface</sub>

```ts
interface DocxExtras {
  /**
   * A copy for beta readers: Word lets them add comments but not change the
   * text, and each chapter's title carries a bookmark naming the chapter
   * (`chapterBookmark`), so their comments find their way back.
   */
  forReaders?: boolean
  /** A copy for an editor: the same bookmarks, and Word's Track Changes already on. */
  forEditor?: boolean
}
```

Extras for particular uses of the Word file.

### `toDocx` <sub>function</sub>

```ts
async function toDocx(manuscript: Manuscript, options: DocxOptions = READING_COPY, extras: DocxExtras = {}): Promise<ExportFile>
```

Build a .docx file.

---

## src/features/export/writers/epub.ts

[Source](../src/features/export/writers/epub.ts)

EPUB 3 exporter. An EPUB is a zip with a fixed layout:

  mimetype                    "application/epub+zip", first and uncompressed
  META-INF/container.xml      points at the package file
  OEBPS/content.opf           metadata, manifest, reading order
  OEBPS/nav.xhtml             table of contents
  OEBPS/cover.xhtml + cover.* cover page and image (only with a cover)
  OEBPS/title.xhtml           title page
  OEBPS/<page>.xhtml          the book's other pages before and after the story (copyright.xhtml…)
  OEBPS/chapter-N.xhtml       one file per chapter
  OEBPS/part-N.xhtml          a part's page, before chapter N (nav.xhtml nests its chapters)
  OEBPS/notes.xhtml           the notes, when they go at the end of the book
  OEBPS/style.css
  OEBPS/*.woff                the titles' font, for a design that has one

Notes are linked both ways (`c2-r1` the marker, `c2-n1` the note: chapter
2's first note). At the foot of the page they're EPUB footnotes, which
readers show as pop-ups; otherwise endnotes after the chapter or in
notes.xhtml.

Zipped with fflate (small, synchronous).

### `pictureId` <sub>function</sub>

```ts
const pictureId = (c: number, n: number) => …
```

The id of a picture in chapter `c` (from 1), the chapter's block `n` (from 0): how Layout knows one that's clicked.

### `toEpub` <sub>function</sub>

```ts
function toEpub(m: Manuscript, options: EpubOptions & { design?: BookDesign; now?: Date; id?: string } = {}): ExportFile
```

Build an .epub file. `options.cover` adds a cover image and page.
`options.design` is how chapters look, and `options.displayFonts` the files
its titles' font is in. `now` and `id` are injectable for deterministic tests.

---

## src/features/export/writers/pdf.ts

[Source](../src/features/export/writers/pdf.ts)

PDF exporter, using `pdf-lib`. Loaded on demand by the export dialog.

Layout (line breaks, pages) comes from pdfLayout.ts; this file only measures
text with the real fonts and draws. It uses the PDF standard fonts (Times
and Courier), which every PDF reader has, so nothing is embedded and files
stay small. They cover Western European text (WinAnsi); other characters are
replaced with "?" and reported as a warning rather than failing the export.

### `toPdf` <sub>function</sub>

```ts
async function toPdf(manuscript: Manuscript, options: DocxOptions = READING_COPY): Promise<ExportFile>
```

Build a .pdf file with the same layout settings as Word export.

---

## src/features/export/writers/pdfLayout.ts

[Source](../src/features/export/writers/pdfLayout.ts)

Page layout for PDF export, with no PDF library in sight: paragraphs of
styled runs go in, positioned pieces of text come out. The PDF writer
(pdf.ts) only draws what this returns, so line breaking and pagination are
unit-tested here with a fake text measurer.

Units are PDF points (1/72 inch), measured from the top-left of the page.

Footnotes: a run can carry a note (`footnote`), set at the foot of the page
its line lands on, under a short rule. A line moves to the next page when
its notes wouldn't fit under it.

Pictures: one there's no room for, or that fills a page, waits for the next
page while the text runs on, so no page is left half empty.

### `RunStyle` <sub>interface</sub>

```ts
interface RunStyle {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  /** Monospace (code). */
  mono?: boolean
  /** Superscript: smaller and raised (a note's number). */
  sup?: boolean
  /** In the engraved face kept for titles. */
  display?: boolean
  /** Its size, as a share of the paragraph's (small capitals). */
  scale?: number
  /** Extra space between letters, as a share of its size. */
  track?: number
}
```

Text style of a run.

### `LayoutRun` <sub>interface</sub>

```ts
interface LayoutRun extends RunStyle {
  text: string
  /** A footnote this run marks, set at the foot of the page the run lands on. */
  footnote?: LayoutParagraph
}
```

A piece of text in one style. `'\n'` alone is a forced line break.

### `LayoutParagraph` <sub>interface</sub>

```ts
interface LayoutParagraph { …
```

A paragraph to lay out.

### `LayoutSource` <sub>interface</sub>

```ts
interface LayoutSource {
  chapter: string
  block: number
}
```

A block of a chapter (counting from 0; -1 is its title).

### `LayoutPicture` <sub>interface</sub>

```ts
interface LayoutPicture extends PictureInfo {
  /** The text under it (not under a full page). */
  under?: LayoutParagraph
}
```

A picture to set.

### `PlacedPicture` <sub>interface</sub>

```ts
interface PlacedPicture extends PictureInfo {
  page: number
  x: number
  /** From the top of the page. */
  y: number
  width: number
  height: number
  full: boolean
  /** The text's width, and the widest this one could be on a page (a tall one runs out of height first). */
  room: { text: number; most: number }
  source?: LayoutSource
}
```

A picture in its place. A `full` one covers its page out to the edges, cropped to fit.

### `PlacedBlock` <sub>interface</sub>

```ts
interface PlacedBlock {
  page: number
  top: number
  bottom: number
  source: LayoutSource
}
```

Where a block (or as much of it as is on one page) stands on the page.

### `LaidOut` <sub>interface</sub>

```ts
interface LaidOut {
  items: PlacedText[]
  rules: PlacedRule[]
  ornaments: PlacedOrnament[]
  pictures: PlacedPicture[]
  /** Where each block of the chapters is, a page at a time. */
  blocks: PlacedBlock[]
  /** The new-page marks, on the pages they start. */
  marks: { page: number; source: LayoutSource }[]
  pageCount: number
  /** Which pages are openings. */
  openings: Map<number, 'title' | 'chapter'>
  /** Where everything with a name starts. */
  starts: PageStart[]
}
```

Everything in its place.

### `DropCap` <sub>interface</sub>

```ts
interface DropCap {
  /** A quote or bracket before the letter, hung in the margin. */
  mark: string
  letter: string
  italic?: boolean
  display?: boolean
  /** The style it has when it isn't dropped. */
  plain: RunStyle
}
```

A paragraph's first letter, set large. `runs` holds the text after it.

### `PlacedText` <sub>interface</sub>

```ts
interface PlacedText extends RunStyle {
  /** 0-based page index. */
  page: number
  x: number
  /** Baseline, from the top of the page. */
  baseline: number
  text: string
  size: number
  width: number
  /** Added to every space, to stretch a justified line. */
  spacing?: number
}
```

One positioned piece of text, ready to draw.

### `PlacedRule` <sub>interface</sub>

```ts
interface PlacedRule {
  page: number
  x: number
  /** From the top of the page. */
  y: number
  width: number
}
```

A horizontal line to draw (the rule above a page's footnotes).

### `PlacedOrnament` <sub>interface</sub>

```ts
interface PlacedOrnament {
  page: number
  id: OrnamentId
  x: number
  /** From the top of the page. */
  y: number
  /** The type size it goes with. */
  size: number
}
```

An ornament to draw, by its middle.

### `PageStart` <sub>interface</sub>

```ts
interface PageStart {
  /** 0-based page index. */
  page: number
  name: string
  /** In an e-book, the id of the file it is. */
  file?: string
}
```

Where something with a name begins: a chapter, a part, the copyright page.

### `PageGeometry` <sub>interface</sub>

```ts
interface PageGeometry {
  width: number
  height: number
  /** All four margins, unless `book` gives them one by one. */
  margin: number
  /** A bound book's margins: the inside one is on the left of right-hand pages (the first, third…) and on the right of the others. */
  book?: { top: number; bottom: number; inside: number; outside: number }
  /** How tall a style's capitals are, as a share of the type size (to fit drop caps to their lines). */
  capHeight?: (style: RunStyle) => number
}
```

Page size and margins.

### `Measure` <sub>type</sub>

```ts
type Measure = (text: string, style: RunStyle, size: number) => number
```

Measures text width in points for a style and size (the PDF fonts' metrics in production).

### `LINE_HEIGHT` <sub>const</sub>

```ts
const LINE_HEIGHT = 1.15
```

Normal line height as a multiple of the font size, before line spacing.

### `SUP_SCALE` <sub>const</sub>

```ts
const SUP_SCALE = 0.6
```

A superscript's size, as a share of its paragraph's.

### `layoutParagraphs` <sub>function</sub>

```ts
function layoutParagraphs(
  paragraphs: LayoutParagraph[],
  page: PageGeometry,
  measure: Measure,
): LaidOut
```

Lay paragraphs out on pages.
- **Returns:** every piece of text with its page and position, the rules to draw
(above footnotes), ornaments and pictures, and what's where.

### `INCH` <sub>const</sub>

```ts
const INCH = 72
```

Points per inch.

### `PDF_PAGE` <sub>const</sub>

```ts
const PDF_PAGE: Record<DocxOptions['pageSize'], { width: number; height: number }>
```

Page sizes in points.

### `Look` <sub>interface</sub>

```ts
interface Look {
  pageHeight: number
  /** Type size, and line spacing as a multiple of the usual. */
  size: number
  spacing: number
  /** The first line of a paragraph starts this far in. */
  indent: number
  noteSize: number
  /** How far down the page chapters start. */
  chapterTop: number
  /** Word count on the title page. */
  wordCount?: boolean
  /** Set as a book: justified, no indent after a chapter's start or a break, no lines left alone, and quiet titles. */
  book?: {
    justify: boolean
    /** Chapters start on right-hand pages (the title page, parts and the first chapter always do). */
    chaptersOnRight: boolean
    /** How chapters open, and what marks a scene break. */
    design: BookDesign
  }
}
```

How a manuscript's paragraphs are set: the plain look of the Word export, or a printed book's.

### `manuscriptLook` <sub>function</sub>

```ts
const manuscriptLook = (options: DocxOptions): Look => …
```

The look of an ordinary PDF: the Word export's.

### `manuscriptParagraphs` <sub>function</sub>

```ts
function manuscriptParagraphs(m: Manuscript, look: Look): LayoutParagraph[]
```

The manuscript as layout paragraphs: a title page, then each chapter
starting on a new page some way down (or "* * *" between chapters when
titles are off). A part has a page of its own before its first chapter.
The plain look mirrors the Word export's layout. Notes are footnotes
numbered through the book, or endnotes numbered per chapter after each
chapter or at the end.

---

## src/features/export/writers/text.ts

[Source](../src/features/export/writers/text.ts)

Markdown and plain-text exporters. Both are synchronous and dependency-free.

Notes: Markdown uses footnotes (`[^2-1]`, chapter 2's first note), defined
after their chapter, or under "Notes" at the end for `book`; Markdown
renderers number them for themselves. Plain text marks them "[1]" and lists
them after the chapter, or at the end for `book`.

A part is a heading over its chapters: `# Part One` in Markdown, capitals
with more room above in plain text.

### `toMarkdown` <sub>function</sub>

```ts
function toMarkdown(m: Manuscript): ExportFile
```

Markdown: `# Chapter` headings, emphasis kept, `* * *` scene breaks, footnotes.

### `toPlainText` <sub>function</sub>

```ts
function toPlainText(m: Manuscript): ExportFile
```

Plain text: titles in capitals, blank lines between paragraphs, notes as "[1]".

---

## src/features/hush/hush.ts

[Source](../src/features/hush/hush.ts)

### `HUSH_AFTER` <sub>const</sub>

```ts
const HUSH_AFTER = 2500
```

Typing this long begins it, so fixing one word doesn't.

### `HUSH_ENDS` <sub>const</sub>

```ts
const HUSH_ENDS = 12_000
```

Stopping this long ends it: longer than a pause for the next sentence.

### `Hush` <sub>interface</sub>

```ts
interface Hush {
  on: boolean
  /** When this run of typing began, and its last key. */
  began: number
  last: number
  /** How far the mouse has come since the last key. */
  moved: number
}
```

What's happened so far. Times are in ms.

### `NOT_HUSHED` <sub>const</sub>

```ts
const NOT_HUSHED: Hush = { on: false, began: 0, last: -Infinity, moved: 0 }
```

Everything showing, nothing typed.

### `typed` <sub>function</sub>

```ts
function typed(h: Hush, now: number): Hush
```

A key was typed.

### `mouseMoved` <sub>function</sub>

```ts
function mouseMoved(h: Hush, by: number): Hush
```

The mouse went `by` px.

---

## src/features/hush/useHush.ts

[Source](../src/features/hush/useHush.ts)

### `useHush` <sub>function</sub>

```ts
function useHush(writing: boolean): string
```

The app shell's classes for "Dim while typing"
(opt-in): the panels, the rail and the bars step back while the writer
types. The companion comes forward again when they have something to say.
- `writing`: whether the page is what's open; elsewhere nothing fades.

---

## src/features/ideas/IdeasView.tsx

[Source](../src/features/ideas/IdeasView.tsx)

### `IdeasView` <sub>component</sub>

```ts
function IdeasView()
```

The ideas board: a second canvas for brainstorming, apart from the story
map. Double-click to add an idea; drag between cards to link them;
right-click a card to tint it, promote it, or bin it (Delete bins the
selection). Every change is one undo step.

---

## src/features/ideas/ideas.ts

[Source](../src/features/ideas/ideas.ts)

The ideas board's changes, as pure functions on the board (see
`IdeasBoard`): the store applies them through `updateIdeas`, so each is one
undo step. Tested without the store.

### `EMPTY_BOARD` <sub>const</sub>

```ts
const EMPTY_BOARD: IdeasBoard = { cards: {}, positions: {}, links: [] }
```

A board with nothing on it.

### `SLOT` <sub>const</sub>

```ts
const SLOT = { w: 250, h: 150 }
```

Room an idea card takes when placing new ones (its width plus a gap, and a typical height).

### `freeSpots` <sub>function</sub>

```ts
function freeSpots(board: IdeasBoard, count: number, at?: { x: number; y: number }): { x: number; y: number }[]
```

Where to put `count` new ideas: in rows below everything on the board, or
from `at` when given (a double-click on the board).

### `addIdeas` <sub>function</sub>

```ts
function addIdeas(board: IdeasBoard, texts: string[], author: IdeaCard['author'], at?: { x: number; y: number }): { board: IdeasBoard; ids: Id[] }
```

Add ideas, placed together; returns the board and their ids.

### `editIdea` <sub>function</sub>

```ts
function editIdea(board: IdeasBoard, id: Id, patch: Partial<Pick<IdeaCard, 'text' | 'color'>>): IdeasBoard
```

Change an idea's text or tint.

### `moveIdeas` <sub>function</sub>

```ts
function moveIdeas(board: IdeasBoard, moved: Record<Id, { x: number; y: number }>): IdeasBoard
```

Move ideas (one drag of one card or a selection).

### `linkIdeas` <sub>function</sub>

```ts
function linkIdeas(board: IdeasBoard, from: Id, to: Id): IdeasBoard
```

Link two ideas (no self-links or repeats, either way round).

### `unlinkIdeas` <sub>function</sub>

```ts
function unlinkIdeas(board: IdeasBoard, linkIds: Id[]): IdeasBoard
```

Remove links by id.

### `removeIdeas` <sub>function</sub>

```ts
function removeIdeas(board: IdeasBoard, ids: Id[]): IdeasBoard
```

Bin ideas, with their links.

### `IDEA_COLORS` <sub>const</sub>

```ts
const IDEA_COLORS: readonly RegionColor[] = ['plain', 'rose', 'amber', 'green', 'violet', 'blue']
```

The tints an idea can take; same names and colors as regions.

### `nameFromIdea` <sub>function</sub>

```ts
function nameFromIdea(text: string): string
```

A name for a codex entry made from an idea: its first line, without a
trailing full stop, up to a few words.

---

## src/features/ideas/ideasActions.ts

[Source](../src/features/ideas/ideasActions.ts)

Ideas board changes that reach beyond the board: ideas arriving from the
companion, and promoting an idea to a codex entry or a story-map note.
Each is one undo step (changes in one tick join one step).

### `putIdeas` <sub>function</sub>

```ts
function putIdeas(texts: string[], author: IdeaCard['author'], at?: { x: number; y: number }): Id[]
```

Put ideas on the board, placed together below what's there. @returns their ids.

### `promoteToEntry` <sub>function</sub>

```ts
function promoteToEntry(ideaId: Id, kind: CodexKind): Id | null
```

Make an idea a codex entry: its first line is the name, the rest the
summary. The idea leaves the board and the entry's card is pinned, so its
details can be filled in straight away.
- **Returns:** the entry's id, or null if the idea is gone or empty.

### `promoteToNote` <sub>function</sub>

```ts
function promoteToNote(ideaId: Id): Id | null
```

Move an idea to the story map as a note. @returns the note's id, or null if the idea is gone.

---

## src/features/import/ImportDialog.tsx

[Source](../src/features/import/ImportDialog.tsx)

### `ImportDialog` <sub>component</sub>

```ts
function ImportDialog()
```

Reviewing an import before it happens: the chapters found, the names found
(tick the ones to add to the codex, and say what each is), and whether it
becomes a new project or joins this one.

---

## src/features/import/bringIn.ts

[Source](../src/features/import/bringIn.ts)

Bringing an import into a project, in one pure step: chapters (with their
synopses, status, scene summaries and notes), codex entries, plot threads,
links, research and canvas notes. The same step makes a new project (from a
blank one) or adds to the open one (as one undo step).

### `KeywordRole` <sub>type</sub>

```ts
type KeywordRole = 'thread' | 'skip' | CodexKind
```

What a keyword becomes: a plot thread, a codex entry of a kind (linked to its chapters), or nothing.

### `KeywordChoice` <sub>interface</sub>

```ts
interface KeywordChoice {
  name: string
  /** Chapters and scenes it's on. */
  count: number
  role: KeywordRole
}
```

A keyword and what the writer chose it becomes.

### `EntryDraft` <sub>interface</sub>

```ts
interface EntryDraft {
  kind: CodexKind
  name: string
  aliases?: string[]
  summary?: string
  fields?: Record<string, string>
}
```

An entry to add to the codex (a name found, or a sketch).

### `ImportPlan` <sub>interface</sub>

```ts
interface ImportPlan {
  chapters: ImportedChapter[]
  entries: EntryDraft[]
  keywords?: KeywordChoice[]
  /** For the research shelf; an image's `image` is an id in `images`. */
  research?: { kind: 'quote' | 'image'; title: string; text: string; image?: Id }[]
  images?: Record<Id, string>
  /** Loose canvas notes. */
  notes?: string[]
}
```

Everything settled in the import dialog, ready to bring in.

### `bringIn` <sub>function</sub>

```ts
function bringIn(project: Project, plan: ImportPlan): { project: Project; firstChapter: Id | null }
```

The project with the import added after what's there. An entry, thread or
link the project already has (by name) is used rather than made twice.
- **Returns:** the project, and the first chapter added (to open).

---

## src/features/import/importStore.ts

[Source](../src/features/import/importStore.ts)

Importing a manuscript: choose a file with the themed browser (which shows
what's in it), then the import dialog (ImportDialog.tsx) shows the chapters
and the names found, and brings it in as a new project or into this one.
A Scrivener project (its .scrivx, or a backup .zip) brings its synopses,
keywords, notes, sketches and research too (scrivener/scrivener.ts).

### `FoundName` <sub>interface</sub>

```ts
interface FoundName {
  name: string
  /** Shorter forms found too ("Brask" for "Captain Brask"); they become aliases. */
  aliases: string[]
  count: number
  kind: CodexKind
  /** Ticked to be added. */
  add: boolean
}
```

A name found in the manuscript, offered as a codex entry.

### `ScrivenerPending` <sub>interface</sub>

```ts
interface ScrivenerPending extends Omit<ScrivenerExtras, 'keywords'> {
  keywords: KeywordChoice[]
}
```

What a Scrivener project brings besides chapters, with a choice for each keyword.

### `PendingImport` <sub>interface</sub>

```ts
interface PendingImport {
  fileName: string
  /** The new project's title, if it becomes one. */
  title: string
  manuscript: ImportedManuscript
  names: FoundName[]
  scrivener?: ScrivenerPending
}
```

An import waiting for the writer's go-ahead.

### `useImportStore` <sub>const</sub>

```ts
const useImportStore
```

The import waiting for the writer's go-ahead (ImportDialog.tsx shows it).

### `describeManuscript` <sub>function</sub>

```ts
function describeManuscript(m: ImportedManuscript, extras?: Pick<ScrivenerExtras, 'sketches' | 'research'>): string
```

One line about a manuscript (and what a Scrivener project brings besides), for the file browser's preview.

### `namesIn` <sub>function</sub>

```ts
function namesIn(m: ImportedManuscript, known: string[]): FoundName[]
```

The names a manuscript mentions that `known` doesn't cover, most mentioned
first. A shorter name that's part of a longer one ("Brask" in "Captain
Brask") joins it as an alias, and their mentions add up.

### `startImport` <sub>function</sub>

```ts
async function startImport(): Promise<void>
```

File → Import manuscript…: choose a file, then review it in the import dialog.

### `finishImport` <sub>function</sub>

```ts
async function finishImport(into: 'new' | 'current'): Promise<void>
```

Bring the pending import in: as a new project (in memory until "Save
as…", like a new blank project), or added to this one (one undo step). The
ticked names, and a Scrivener project's sketches, keywords, notes and
research, come along either way.

---

## src/features/import/parseManuscript.ts

[Source](../src/features/import/parseManuscript.ts)

Reading a manuscript written elsewhere (.txt, .md, .docx) into chapters.
Pure: bytes in, chapters out, so it's tested without a desktop.

Chapters are found the way writers mark them:
- Word: paragraphs styled Heading 1 (or Title), else lines that read like a
  chapter heading;
- Markdown: the top level of headings used (# if any, else ##);
- plain text, and the fallbacks above: lines like "Chapter 3", "CHAPTER
  THREE: The Marsh", "Prologue", "Epilogue", "Part Two".
With none of those, the whole file is one chapter named after the file.
A "Part Two" with nothing written under it but chapters is a part, not a
chapter.
Italics and bold are kept; "***" and similar lines become scene breaks.

### `ImportedChapter` <sub>interface</sub>

```ts
interface ImportedChapter {
  title: string
  content: JSONContent
  wordCount: number
  synopsis?: string
  status?: ChapterStatus
  /** The name of the part it's in. */
  part?: string
  /** Keywords on the whole chapter (they become plot threads or links to entries). */
  keywords?: string[]
  /** One-line summaries of its scenes, by scene key (`opening`, else the break's id). */
  sceneSummaries?: Record<string, string>
  /** Keywords on single scenes, by scene key. */
  sceneKeywords?: Record<string, string[]>
  /** Notes kept beside the text; each becomes a canvas note linked to the chapter. */
  notes?: string[]
}
```

One chapter read from the file. The optional parts come from richer sources (a Scrivener binder).

### `ImportedManuscript` <sub>interface</sub>

```ts
interface ImportedManuscript {
  chapters: ImportedChapter[]
  /** How chapters were told apart, said plainly ("Heading 1 paragraphs"). */
  splitBy: string
  wordCount: number
}
```

What was read: the chapters, and how they were found (for the preview).

### `Run` <sub>type</sub>

```ts
type Run = { text: string; italic?: boolean; bold?: boolean }
```

A stretch of a paragraph's text with one styling.

### `IMPORT_EXTENSIONS` <sub>const</sub>

```ts
const IMPORT_EXTENSIONS = ['docx', 'md', 'markdown', 'txt'] as const
```

The file types the importer reads.

### `SCENE_BREAK_LINE` <sub>const</sub>

```ts
const SCENE_BREAK_LINE
```

A line that stands for a scene break: `***`, `###`, `---`, `~~~`, `§`, `⁂`.

### `paragraph` <sub>function</sub>

```ts
function paragraph(runs: Run[]): JSONContent
```

A paragraph node from runs, with their bold and italic marks.

### `titleFromFileName` <sub>function</sub>

```ts
function titleFromFileName(fileName: string): string
```

A title from a file name: no extension, spaces for dashes and underscores,
and capitals when the name had none ("the-salt-road.md" → "The Salt Road").

### `parseText` <sub>function</sub>

```ts
function parseText(text: string, fileName: string): ImportedManuscript
```

Plain text: paragraphs are separated by blank lines, or by line breaks when the file has no blank lines.

### `parseMarkdown` <sub>function</sub>

```ts
function parseMarkdown(text: string, fileName: string): ImportedManuscript
```

Markdown: chapters at the top heading level used, or the next one down when the top one names parts.

### `parseDocx` <sub>function</sub>

```ts
function parseDocx(bytes: Uint8Array, fileName: string): ImportedManuscript
```

Word (.docx): paragraphs, their styles, and italic / bold runs, from word/document.xml.

### `parseManuscript` <sub>function</sub>

```ts
function parseManuscript(bytes: Uint8Array, fileName: string): ImportedManuscript
```

Read any supported file by its extension. Throws with a plain message for anything else.

---

## src/features/import/scrivener/rtf.ts

[Source](../src/features/import/scrivener/rtf.ts)

Reading the RTF Scrivener keeps each document's text in: paragraphs of
runs, with bold and italics. Pure, and only as much RTF as prose needs:
tables of fonts and colours, pictures, headers, footnotes and the like are
skipped; links keep their words; special characters (`\'e9`, `舒`,
`\emdash`, curly quotes) are decoded.

### `rtfParagraphs` <sub>function</sub>

```ts
function rtfParagraphs(rtf: string): Run[][]
```

The paragraphs of an RTF document, each a list of runs (neighbours with the
same styling joined). Blank paragraphs are left out; spaces at either end of
a paragraph are trimmed.

### `decodeRtf` <sub>function</sub>

```ts
function decodeRtf(bytes: Uint8Array): string
```

RTF bytes as text. RTF is ASCII with escapes, but some programs write
characters straight in: as UTF-8 when the bytes are valid UTF-8, else
byte by byte as Windows-1252.

---

## src/features/import/scrivener/scrivener.ts

[Source](../src/features/import/scrivener/scrivener.ts)

Reading a Scrivener project: the binder (the .scrivx file) and the files
beside it, into chapters with their synopses, status, keywords and notes,
plus the character and place sketches, the research and loose notes.
Pure but for the reader it's given, so it reads a project folder on the
desktop and a backup .zip alike, and is tested without either.

Both layouts Scrivener has used are read: Scrivener 3 keeps each item in
`Files/Data/<UUID>/` (content.rtf, synopsis.txt, notes.rtf), Scrivener 2 in
`Files/Docs/<ID>.rtf`, `<ID>_synopsis.txt` and `<ID>_notes.rtf`.

The Draft (Manuscript) folder becomes chapters:
- a document on its own is a chapter;
- a folder of documents is a chapter, its documents the scenes (joined by
  scene breaks, each scene's synopsis, or else its title, its summary);
- a folder of folders is a part: what's inside is read the same way.

### `ScrivenerReader` <sub>type</sub>

```ts
type ScrivenerReader = (path: string) => Promise<Uint8Array | null>
```

Reads a file of the project by its path inside the project folder ("Files/Data/…"); null when there's none.

### `ImportedSketch` <sub>interface</sub>

```ts
interface ImportedSketch {
  kind: CodexKind
  name: string
  summary: string
  /** "Label: value" lines of the sketch. */
  fields: Record<string, string>
}
```

A sketch from a Characters, Places (and so on) folder, for the codex.

### `ImportedResearch` <sub>interface</sub>

```ts
interface ImportedResearch {
  kind: 'quote' | 'image'
  /** The document's title (a quote's source, an image's caption). */
  title: string
  /** A quote's words. */
  text: string
  /** An image, as a data URL (shrunk when it's brought in). */
  image?: string
}
```

A research document: its words become a quote, a picture an image on the shelf.

### `ImportedKeyword` <sub>interface</sub>

```ts
interface ImportedKeyword {
  name: string
  count: number
}
```

A keyword used in the draft, and on how many chapters and scenes.

### `ScrivenerExtras` <sub>interface</sub>

```ts
interface ScrivenerExtras {
  keywords: ImportedKeyword[]
  sketches: ImportedSketch[]
  research: ImportedResearch[]
  /** Documents from a Notes or Ideas folder, as canvas notes. */
  notes: string[]
  /** What isn't brought in (other folders, PDFs, web pages), by title. */
  leftOut: string[]
}
```

What a Scrivener project holds besides the manuscript.

### `ScrivenerImport` <sub>interface</sub>

```ts
interface ScrivenerImport {
  manuscript: ImportedManuscript
  extras: ScrivenerExtras
}
```

A Scrivener project, read.

### `statusFromName` <sub>function</sub>

```ts
function statusFromName(name: string): ChapterStatus | undefined
```

A status's name as Inkwell's: done, revising or draft (none for "No Status").

### `sketchKindOf` <sub>function</sub>

```ts
function sketchKindOf(folder: string): CodexKind | null
```

The kind of sketch a folder holds, from its name ("Characters", "Places"); null when it isn't one.

### `sketchOf` <sub>function</sub>

```ts
function sketchOf(kind: CodexKind, name: string, lines: string[], synopsis = ''): ImportedSketch
```

A sketch from a document: "Label: value" lines are its details (a label
alone on its line takes the lines after it), the rest its summary, after
the synopsis.

### `parseScrivener` <sub>function</sub>

```ts
async function parseScrivener(scrivx: string, read: ScrivenerReader, fileName: string): Promise<ScrivenerImport>
```

Read a Scrivener project from its .scrivx text and a reader for the files
beside it.
@throws When the .scrivx isn't a Scrivener project, or has no Draft folder.

### `zippedProject` <sub>function</sub>

```ts
function zippedProject(bytes: Uint8Array, fileName: string): { scrivxName: string; scrivx: string; read: ScrivenerReader }
```

A Scrivener project inside a .zip (a Scrivener backup, or a zipped .scriv
folder): its .scrivx (the one nearest the top) and a reader for the files
beside it.
@throws When the file isn't a zip, or has no .scrivx in it.

---

## src/features/kinds/KindStyles.tsx

[Source](../src/features/kinds/KindStyles.tsx)

### `KindStyles` <sub>component</sub>

```ts
function KindStyles()
```

The tints of the book's own kinds, as a stylesheet (see kindCss.ts). Mounted once in the app.

---

## src/features/kinds/KindsDialog.tsx

[Source](../src/features/kinds/KindsDialog.tsx)

### `KindsDialog` <sub>component</sub>

```ts
function KindsDialog()
```

The codex kinds editor: the built-in kinds, and the book's own (name, tint, face, suggested details).

---

## src/features/kinds/kindCss.ts

[Source](../src/features/kinds/kindCss.ts)

The book's own kinds get their tint the way the built-in ones do: through
the same classes (`card-face--<kind>`, `kind-swatch--<kind>` and the rest),
whose rules are written here from each kind's color and mounted once
(`KindStyles`). Every rule borrows an existing token, so a kind follows the
skin like everything else.

### `kindStyles` <sub>function</sub>

```ts
function kindStyles(kinds: readonly CustomKind[] | undefined): string
```

The CSS for the book's own kinds (empty when it has none). Ids that aren't safe in a class name are skipped.

---

## src/features/kinds/kindsStore.ts

[Source](../src/features/kinds/kindsStore.ts)

### `useKindsStore` <sub>const</sub>

```ts
const useKindsStore
```

Whether the codex kinds editor is open.

---

## src/features/languages/LanguagesDialog.tsx

[Source](../src/features/languages/LanguagesDialog.tsx)

### `LanguagesDialog` <sub>component</sub>

```ts
function LanguagesDialog()
```

The languages window (Story → World → Languages): each one's dictionary, sounds and notes.

---

## src/features/languages/WordPreview.tsx

[Source](../src/features/languages/WordPreview.tsx)

### `WordPreview` <sub>component</sub>

```ts
function WordPreview({ word, anchor }: { word: string; anchor: DOMRect })
```

What a word of the story's own languages means, by the word in the prose.

---

## src/features/languages/commonMeanings.ts

[Source](../src/features/languages/commonMeanings.ts)

### `MeaningGroup` <sub>interface</sub>

```ts
interface MeaningGroup {
  id: string
  label: string
  meanings: string[]
}
```

A group of common meanings.

### `COMMON_MEANINGS` <sub>const</sub>

```ts
const COMMON_MEANINGS: readonly MeaningGroup[]
```

The groups, in menu order.

---

## src/features/languages/english.ts

[Source](../src/features/languages/english.ts)

What the thesaurus adds: which made-up words are real English ones, and words that mean the same.

### `isEnglishWord` <sub>function</sub>

```ts
function isEnglishWord(word: string, data: WordData | null): boolean
```

Whether a word is an English one already, so it would read as that.

### `sameMeaning` <sub>function</sub>

```ts
function sameMeaning(word: string, data: WordData | null): ReadonlySet<string>
```

Words that mean the same as one, in its commonest meanings.

---

## src/features/languages/languageNames.ts

[Source](../src/features/languages/languageNames.ts)

Names from a language: two of its words put together ("Black River"), or its sounds alone. Offline, no model.

### `languageNames` <sub>function</sub>

```ts
function languageNames(language: Language, forWhat: NameFor, count: number, { refuse, random = Math.random }: { refuse: (name: string) => boolean; random?: () => number }): NameIdea[]
```

Names that sound like the language, about half with a meaning when its dictionary has the words for it.
- `refuse`: Names not to make: the story's own, and ones already shown.

---

## src/features/languages/languages.ts

[Source](../src/features/languages/languages.ts)

Languages of the story's world: sounds and syllable shapes make words that
belong together, and a dictionary says what they mean. The pure parts:
making words, changing a language, and finding its words in text. Grammar
stays as the writer's notes.

### `SOUND_SETS` <sub>const</sub>

```ts
const SOUND_SETS: readonly { id: string; label: string; sounds: LanguageSounds }[]
```

Sounds to start a new language from.

### `parseSounds` <sub>function</sub>

```ts
function parseSounds(text: string): string[]
```

Sounds as typed ("t k th") to a list. One typed twice stays twice: it's meant to come up more.

### `parseShapes` <sub>function</sub>

```ts
function parseShapes(text: string): string[]
```

Syllable shapes as typed, keeping those that can be used: letters C, V and F, with a vowel.

### `SYLLABLES_MAX` <sub>const</sub>

```ts
const SYLLABLES_MAX = 5
```

Most syllables in a word.

### `isMouthful` <sub>function</sub>

```ts
const isMouthful = (word: string): boolean => …
```

A mouthful: the same letter three times running, or four vowels.

### `makeWords` <sub>function</sub>

```ts
function makeWords(s: LanguageSounds, count: number, { refuse, least = 1, random = Math.random }: { refuse?: (word: string) => boolean; least?: number; random?: () => number } = {}): string[]
```

Make words up from a language's sounds, all different.
- `options.refuse`: Words not to make: ones there already, real English ones.
- `options.least`: Fewest syllables, over the language's own.
- **Returns:** Up to `count`; fewer when its sounds can't make that many.

### `newLanguage` <sub>function</sub>

```ts
function newLanguage(name: string, soundSet: string): Language
```

A new language with the sounds of one of the sets.

### `languageNameProblem` <sub>function</sub>

```ts
function languageNameProblem(languages: readonly Language[], name: string, own?: Id): string | null
```

Why a language can't have this name, or null.

### `changeLanguage` <sub>function</sub>

```ts
function changeLanguage(project: Project, id: Id, fn: (language: Language) => Language | null): Project
```

The project with one language changed (or taken out, when `fn` returns null).

### `addLanguage` <sub>function</sub>

```ts
function addLanguage(project: Project, language: Language): Project
```

The project with a new language, last.

### `withWords` <sub>function</sub>

```ts
function withWords(language: Language, words: { word: string; meaning: string }[]): Language
```

A language with more words.

### `meaningsOf` <sub>function</sub>

```ts
function meaningsOf(meaning: string): string[]
```

What a word means, one by one: "river, stream" is both. Without "to", "the" or "a", lower case.

### `missingMeanings` <sub>function</sub>

```ts
function missingMeanings(language: Language, group: string = 'all'): string[]
```

The common meanings a language has no word for yet, of one group or all of them.

### `wordsFor` <sub>function</sub>

```ts
function wordsFor(language: Language, meaning: string, same: (word: string) => ReadonlySet<string> = () => new Set()): LanguageWord[]
```

The language's words for a meaning: exactly it first, then for a word that means the same.
- `same`: Words meaning the same as one (from the thesaurus), when known.

### `FoundWord` <sub>interface</sub>

```ts
interface FoundWord {
  language: Language
  word: LanguageWord
}
```

One of the story's own words, found somewhere.

### `lookUpWord` <sub>function</sub>

```ts
function lookUpWord(languages: readonly Language[] | undefined, spelled: string): FoundWord[]
```

Every entry spelled like this, in any of the languages.

### `wordPlaces` <sub>function</sub>

```ts
function wordPlaces(languages: readonly Language[] | undefined, text: string): { from: number; to: number }[]
```

Where the languages' words are in a text, as whole words.

### `wordUses` <sub>function</sub>

```ts
function wordUses(languages: readonly Language[] | undefined, text: string): Map<string, number>
```

How often each word is used in a text, by its spelling in lower case.

### `wordsExplained` <sub>function</sub>

```ts
function wordsExplained(languages: readonly Language[] | undefined, text: string): string
```

The words in a text and what they mean, in a line for the companion; empty when there are none.

---

## src/features/languages/languagesStore.ts

[Source](../src/features/languages/languagesStore.ts)

### `LanguageAsk` <sub>interface</sub>

```ts
interface LanguageAsk {
  /** A word to look up or add. */
  word?: string
  /** A meaning to find or make a word for. */
  meaning?: string
  /** Put a word in the text in place of the one clicked. False if it couldn't. */
  replace?: (word: string) => boolean
}
```

What the languages window was opened for, from the page.

### `useLanguagesStore` <sub>const</sub>

```ts
const useLanguagesStore
```

Whether the languages window is open, on which language and what for.

---

## src/features/languages/menuContributions.ts

[Source](../src/features/languages/menuContributions.ts)

The story's languages in the manuscript's right-click menu, once there is one. Imported once by the app shell.

---

## src/features/layout/EbookPages.tsx

[Source](../src/features/layout/EbookPages.tsx)

### `EbookPages` <sub>component</sub>

```ts
function EbookPages({ epub, of, bar, listening }: { epub: Uint8Array; of: Manuscript; bar: HTMLElement | null; listening: () => boolean })
```

The e-book in the Layout view: its pictures can be clicked. `bar` is where its page buttons go.

---

## src/features/layout/LayoutPanel.tsx

[Source](../src/features/layout/LayoutPanel.tsx)

### `LayoutPanel` <sub>component</sub>

```ts
function LayoutPanel(props: LayoutPanelProps)
```

Beside the pages: what's selected on them, or else how the whole book is set.

---

## src/features/layout/LayoutView.tsx

[Source](../src/features/layout/LayoutView.tsx)

### `LayoutView` <sub>component</sub>

```ts
function LayoutView()
```

The Layout view: the finished book's own pages, set by the same engine as
the exports, with a panel beside them. Pictures and new pages are added,
moved and changed here; with neither selected, the panel is the book's
settings, which the Export dialog shares.

---

## src/features/layout/PageButton.tsx

[Source](../src/features/layout/PageButton.tsx)

### `PageButton` <sub>component</sub>

```ts
function PageButton({ onClick, onKeyDown, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'onClick'> & { onClick: (e: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => void })
```

A button on the paper itself. Not a `button`: skins style those for their own surfaces, and this one is always white.

---

## src/features/layout/PrintPages.tsx

[Source](../src/features/layout/PrintPages.tsx)

### `PrintPages` <sub>component</sub>

```ts
function PrintPages({ book, page, facing, zoom }: { book: PrintBook; page: number; facing: boolean; zoom: number | null })
```

The pages lying open, as they'll be printed: pictures and new pages can be clicked, dragged, and added between paragraphs.

---

## src/features/layout/PrintPicture.tsx

[Source](../src/features/layout/PrintPicture.tsx)

### `PrintPicture` <sub>component</sub>

```ts
function PrintPicture({ book, picture: p, spot, scale, selected, onSelect, onGrab, onKeyDown, onResizing }: PrintPictureProps)
```

A picture on a printed page: clicked to select it, dragged to move it, and resized by its corners.

---

## src/features/layout/addPicture.ts

[Source](../src/features/layout/addPicture.ts)

Bringing a picture into the book from a file. It keeps the file's own
sharpness as far as print needs it, as a JPEG or PNG, which every kind of
book file takes.

### `isTurned` <sub>function</sub>

```ts
function isTurned(bytes: Uint8Array): boolean
```

Whether a JPEG is stored on its side or turned over, with a note to turn it back: browsers heed the note, but a PDF doesn't.

### `choosePicture` <sub>function</sub>

```ts
async function choosePicture(): Promise<PictureInfo | null>
```

Ask for a picture and keep it in the project, ready to go in the text. Null if none was chosen, or it couldn't be read (it says so).

---

## src/features/layout/layoutEdits.ts

[Source](../src/features/layout/layoutEdits.ts)

Changes made in the Layout view, worked out without stores: each takes the
chapters and gives back the text of those it changes, with the block to
have selected after it.

### `LayoutEdit` <sub>interface</sub>

```ts
interface LayoutEdit {
  after: Record<Id, Chapter['content']>
  selected: Spot | null
}
```

Changed chapters' text, and what's selected after.

### `markAt` <sub>function</sub>

```ts
function markAt(book: Book, spot: Spot | null): JSONContent | null
```

The picture or new page at a spot; null if something else is there now.

### `insertMark` <sub>function</sub>

```ts
function insertMark(book: Book, at: Spot, block: JSONContent): LayoutEdit
```

Put a block in before the one at a spot (or last, with none there).

### `changePicture` <sub>function</sub>

```ts
function changePicture(book: Book, at: Spot, patch: Partial<PictureInfo>): LayoutEdit
```

Change what a picture says.

### `draggedShare` <sub>function</sub>

```ts
function draggedShare(p: Pick<PlacedPicture, 'width' | 'height' | 'room'>, outX: number, outY: number): number
```

How wide a picture is, in percent of the text, once one of its corners has
been dragged this far (in points, out from its middle). It stays centered,
so both sides move. The way that's gone further counts, and it stops at the
quarters and at the widest it can be.

### `removeMark` <sub>function</sub>

```ts
function removeMark(book: Book, at: Spot): LayoutEdit
```

Take a block out.

### `moveMark` <sub>function</sub>

```ts
function moveMark(book: Book, from: Spot, to: Spot): LayoutEdit | null
```

Move a block to before the one at `to`, in its own chapter or another. Null when that's where it is.

### `stepSpot` <sub>function</sub>

```ts
function stepSpot(book: Book, from: Spot, way: -1 | 1, laid?: Pick<PrintBook, 'blocks'>): Spot | null
```

Where one step earlier or later puts a block: past one paragraph, or on
into the chapter before or after. A picture that stands on a later page
than the words before it (it fills a page, or had to wait for one) goes past
every paragraph that would leave it where it is, so a step always shows.
Null at either end of the book.

### `Gap` <sub>interface</sub>

```ts
interface Gap {
  y: number
  at: Spot
}
```

A place between blocks where something can go: how far down the page, and the block it would come before.

### `gapsOn` <sub>function</sub>

```ts
function gapsOn(book: Pick<PrintBook, 'blocks'>, page: number): Gap[]
```

The places on a page where something can be added.

### `chapterPage` <sub>function</sub>

```ts
function chapterPage(book: Pick<PrintBook, 'blocks' | 'marks'>, chapter: Id): number | null
```

The page a chapter starts on: its title's, if it has one. Null if it isn't in the book.

### `chapterAt` <sub>function</sub>

```ts
function chapterAt(book: Pick<PrintBook, 'blocks' | 'marks'>, order: readonly Id[], page: number): Id | null
```

The chapter a page is in: the last one started by then, null before the first. `order` is the book's.

### `pageOf` <sub>function</sub>

```ts
function pageOf(book: Pick<PrintBook, 'blocks' | 'marks'>, spot: Spot): number | null
```

The page a block is on, or starts; null if it isn't in the book.

---

## src/features/layout/layoutStore.ts

[Source](../src/features/layout/layoutStore.ts)

The Layout view's state: which page is open, what's selected on it, and an
undo of its own. (The project's undo leaves the text alone, and the
writing page's belongs to that page.)

### `Spot` <sub>interface</sub>

```ts
interface Spot {
  chapter: Id
  block: number
}
```

A block of a chapter: which one, counting from 0.

### `useLayoutStore` <sub>const</sub>

```ts
const useLayoutStore
```

The Layout view's store.

### `showChapter` <sub>function</sub>

```ts
function showChapter(id: Id): void
```

Go to a chapter: its first page in Layout, or else the writing page.

---

## src/features/library/FirstRun.tsx

[Source](../src/features/library/FirstRun.tsx)

### `FirstRun` <sub>component</sub>

```ts
function FirstRun({ name, persona, onMood, onWide }: { name: string; persona: boolean; onMood: (mood: string) => void; onWide?: (wide: boolean) => void })
```

The first run, on the welcome screen: three short steps with the companion
(a look, a model, a first project), each skippable, and Skip setup at any
point. Choices apply as they're made and are all in Settings afterwards.
Help → Welcome tour… walks through it again.
- `onWide`: Told whether the page needs more of the window (every theme showing).

---

## src/features/library/ThemePicker.tsx

[Source](../src/features/library/ThemePicker.tsx)

### `ThemePicker` <sub>component</sub>

```ts
function ThemePicker({ open, onOpen }: { open: boolean; onOpen: (open: boolean) => void })
```

The first run's themes: four in a square (dark over light, each beside its
plain one), and an arrow that slides out the rest in a strip two rows high,
scrolled sideways, with the wheel too. The arrows then go on and back; back from the start
folds it up again.

---

## src/features/library/WelcomeBubble.tsx

[Source](../src/features/library/WelcomeBubble.tsx)

### `WelcomeBubble` <sub>component</sub>

```ts
function WelcomeBubble({ name, persona, children, detail, actions }: { name: string; persona: boolean; children: ReactNode; detail?: ReactNode; actions?: ReactNode })
```

What the companion says on the welcome screen, in a speech bubble pointing
at her (or a plain line, for a companion without a character), with an
optional smaller line of detail under it. Actions, when there are any, sit
under the words.

---

## src/features/library/WelcomeHost.tsx

[Source](../src/features/library/WelcomeHost.tsx)

### `WelcomeHost` <sub>component</sub>

```ts
function WelcomeHost({ mood }: { mood: string })
```

Lunaris on the welcome screen, beside the page: live and full height (her
Vis Anima model, when that test is on) or, otherwise and whenever it can't
load, Inkwell's title art of her, writing on her bed.

---

## src/features/library/WelcomeScreen.tsx

[Source](../src/features/library/WelcomeScreen.tsx)

### `WelcomeScreen` <sub>component</sub>

```ts
function WelcomeScreen()
```

The welcome screen, shown at every launch and from File → Project library…
The companion hosts it: Lunaris (live, or in Inkwell's title art) is beside the
page and greets the writer in a bubble: where they left off, a streak, or
a new version to install. Then the last project to continue, the others,
and new, open, import, or the sample story. On the very first run, three
setup steps (FirstRun) take the projects' place. A companion without a
character gets the same page without her. Encrypted projects show by
folder name only.

---

## src/features/library/firstThemes.ts

[Source](../src/features/library/firstThemes.ts)

Which themes the first run shows, in what order, and how the wheel moves them. The picker fills
columns of two, top then bottom, so each pair here is a column: Selene over
Solaris, then the plain ones, Midnight over Parchment.

### `FIRST_THEMES` <sub>const</sub>

```ts
const FIRST_THEMES: readonly string[] = ['selene', 'solaris', 'midnight', 'parchment']
```

The four shown at first, by column.

### `themeColumns` <sub>function</sub>

```ts
function themeColumns(themes: readonly ThemeDefinition[]): ThemeDefinition[]
```

Every theme in the picker's order: the first four, high contrast, then the rest as they are.

### `wheelStep` <sub>function</sub>

```ts
function wheelStep(
  e: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey' | 'shiftKey'>,
  strip: Pick<HTMLElement, 'scrollLeft' | 'scrollWidth' | 'clientWidth'>,
): number
```

How far a turn of the wheel moves the strip sideways; 0 to leave it alone:
zooming (Ctrl), already sideways (a trackpad, or Shift), or at the end it's
heading for, where the page may scroll instead.

---

## src/features/library/greeting.ts

[Source](../src/features/library/greeting.ts)

What the companion says on the welcome screen. Written here, from what the
library already knows (the time, the last project, its streak), so opening
Inkwell never waits on, or sends anything to, a model. Lines change by the
day, not on every render.

### `Greeting` <sub>interface</sub>

```ts
interface Greeting {
  text: string
  mood: string
}
```

A line, and the mood to say it in (a Vis Anima mood: a state or an expression, with a gesture where one fits).

### `Greeter` <sub>interface</sub>

```ts
interface Greeter {
  name: string
  persona: boolean
}
```

Who's greeting: a companion with a character speaks as themselves; Minimal (no portrait) speaks plainly.

### `partOfDay` <sub>function</sub>

```ts
function partOfDay(now: Date): 'morning' | 'afternoon' | 'evening' | 'night'
```

Part of the day, by the local clock. Night is midnight to five.

### `liveStreak` <sub>function</sub>

```ts
function liveStreak(r: Pick<RecentProject, 'streak' | 'streakDay'>, now: Date): number
```

A streak that still stands: kept today or yesterday (the day isn't over yet).

### `welcomeGreeting` <sub>function</sub>

```ts
function welcomeGreeting({ who, recent, gone, now }: { who: Greeter; recent?: RecentProject; gone?: boolean; now: Date }): Greeting
```

The welcome line (after the first run, whose steps say their own): a hello
for the time of day, and the last project: where it was left, a streak
worth keeping, a long absence, or that its folder is gone.

### `updateGreeting` <sub>function</sub>

```ts
function updateGreeting(who: Greeter, version: string): Greeting
```

The welcome screen's offer of a new version: she brings it up herself, before the writer's into their work.

---

## src/features/library/libraryStore.ts

[Source](../src/features/library/libraryStore.ts)

### `finishFirstRun` <sub>function</sub>

```ts
function finishFirstRun(): void
```

The first run is over (finished or skipped): the welcome screen greets from now on, and doesn't walk through setup again.

### `replayFirstRun` <sub>function</sub>

```ts
function replayFirstRun(): void
```

Walk through the first-run steps again (Help → Welcome tour), on the welcome screen, even with projects in the list.

### `inFirstRun` <sub>function</sub>

```ts
function inFirstRun(s: { welcomed: boolean; touring: boolean; recents: readonly unknown[] }): boolean
```

Whether the welcome screen shows the first-run steps: asked for again, or a first launch with nothing opened yet.

### `useLibraryStore` <sub>const</sub>

```ts
const useLibraryStore
```

The welcome screen and project library. Shown by WelcomeScreen.tsx.

### `showLibrary` <sub>function</sub>

```ts
async function showLibrary(): Promise<void>
```

Show the welcome screen, reading the recent folders and Documents/Inkwell again.

### `hideLibrary` <sub>function</sub>

```ts
const hideLibrary = () => …
```

Hide the welcome screen (back to the open project, or the sample story).

### `refreshLibrary` <sub>function</sub>

```ts
async function refreshLibrary(): Promise<void>
```

Read every recent folder again (gone? counts?) and list the projects in Documents/Inkwell.

### `openFromLibrary` <sub>function</sub>

```ts
async function openFromLibrary(location: string): Promise<boolean>
```

Open a project from the library, back where the writer left off (the view,
and the chapter open in it).
- **Returns:** false if they cancelled unlocking it.

### `forgetRecent` <sub>function</sub>

```ts
function forgetRecent(location: string): void
```

Take a project off the recent list (its folder stays as it is).

### `startRecentTracking` <sub>function</sub>

```ts
function startRecentTracking(): () => void
```

Keep the list current: a project opened or created goes to the top (and
the welcome screen steps aside); its title follows saves; where the writer
is follows the view and chapter. Call once at startup.
- **Returns:** a function that stops it (tests).

---

## src/features/library/recentProjects.ts

[Source](../src/features/library/recentProjects.ts)

The projects opened lately, newest first, for the welcome screen. Kept per
machine (localStorage `inkwell:recent`). An encrypted project is kept by
its folder only: no title or counts, which are sealed on disk.

### `RecentProject` <sub>interface</sub>

```ts
interface RecentProject {
  /** The folder to open: the project's own, or the series' top folder. */
  location: string
  kind: 'project' | 'series'
  encrypted: boolean
  /** Null when encrypted (its folder name is shown instead). */
  title: string | null
  /** Words, chapters and books as last read; null when encrypted or not read yet. */
  words: number | null
  chapters: number | null
  books?: number
  /** When it was last opened (ISO). */
  lastOpened: string
  /** Where the writer left off: the view, and the chapter open in it. */
  view?: WorkspaceView
  chapterId?: Id
  /** That chapter's title, for the welcome screen ("where you left it, in …"). Never kept when encrypted. */
  chapterTitle?: string
  /** Days in a row with writing, as of `streakDay` (YYYY-MM-DD); never kept when encrypted. */
  streak?: number
  streakDay?: string
}
```

A project or series opened lately.

### `MAX_RECENT` <sub>const</sub>

```ts
const MAX_RECENT = 12
```

How many are kept.

### `sameFolder` <sub>function</sub>

```ts
function sameFolder(a: string, b: string): boolean
```

Two locations name the same folder (slashes and a trailing slash aside; Windows paths ignore case).

### `rememberProject` <sub>function</sub>

```ts
function rememberProject(list: readonly RecentProject[], entry: Partial<RecentProject> & Pick<RecentProject, 'location'>, max = MAX_RECENT): RecentProject[]
```

Put a project at the top of the list (or update it there), keeping what
the update leaves out; the oldest go past `max`. An encrypted project never
keeps a title or counts.

### `updateRecent` <sub>function</sub>

```ts
function updateRecent(list: readonly RecentProject[], location: string, patch: Partial<Omit<RecentProject, 'location'>>): RecentProject[]
```

Update a project in place, without moving it (counts read again, where the writer left off).

### `forgetProject` <sub>function</sub>

```ts
const forgetProject = (list: readonly RecentProject[], location: string) => …
```

Take a project off the list (its folder is left alone).

### `readRecents` <sub>function</sub>

```ts
function readRecents(v: unknown): RecentProject[]
```

The saved list, skipping anything malformed.

### `openedAgo` <sub>function</sub>

```ts
function openedAgo(iso: string, now: Date): string
```

"Today", "Yesterday", "3 days ago", or the date.

---

## src/features/linkKinds/KindChips.tsx

[Source](../src/features/linkKinds/KindChips.tsx)

### `KindChips` <sub>component</sub>

```ts
function KindChips({ kind, onPick }: { kind: LinkKind | undefined; onPick: (kind: LinkKind | undefined) => void })
```

The kinds of link as small buttons in a row, one pressed: for saying what a link is while typing its words.

---

## src/features/linkKinds/LinkColorDialog.tsx

[Source](../src/features/linkKinds/LinkColorDialog.tsx)

### `LinkColorDialog` <sub>component</sub>

```ts
function LinkColorDialog()
```

Pick a color for one link, or for every link of a kind: the skin's tints, colors used in this book before, or any other.

---

## src/features/linkKinds/LinkKindsDialog.tsx

[Source](../src/features/linkKinds/LinkKindsDialog.tsx)

### `LinkKindsDialog` <sub>component</sub>

```ts
function LinkKindsDialog()
```

The link kinds editor: the built-in kinds, and the book's own (name, color, line).

---

## src/features/linkKinds/linkKindsStore.ts

[Source](../src/features/linkKinds/linkKindsStore.ts)

### `ColorTarget` <sub>type</sub>

```ts
type ColorTarget = LinkPart | { kind: LinkKindInfo['id'] }
```

Whose color is being picked: one link's (or a step's of it), or a whole kind's.

### `useLinkKindsStore` <sub>const</sub>

```ts
const useLinkKindsStore
```

Whether the link kinds editor and the link color picker are open.

---

## src/features/lunaris/CompanionSettings.tsx

[Source](../src/features/lunaris/CompanionSettings.tsx)

### `CompanionSettings` <sub>component</sub>

```ts
function CompanionSettings()
```

Settings → Companion: pick who sits in the companion window, or write your
own. Stock companions (Lunaris, Minimal) can't be edited; "Make your own"
copies one to change. Personality shapes tone only: the story's facts and
the writing rules always come first.

---

## src/features/lunaris/LunarisAvatar.tsx

[Source](../src/features/lunaris/LunarisAvatar.tsx)

### `AvatarRendererProps` <sub>interface</sub>

```ts
interface AvatarRendererProps {
  companion: Companion
  mood: AvatarMood
  size: number
}
```

Renderer contract: anything that takes a companion and a mood and draws
them. Today: Lunaris's picture, a writer companion's initial, or (Minimal)
a plain mark. Testing: Lunaris's Vis Anima model (live/), whose stills
per mood stand in for her picture here when the test is on.

### `CompanionPortrait` <sub>component</sub>

```ts
function CompanionPortrait({ companion, mood, size }: AvatarRendererProps)
```

A companion's face at a mood, in a round frame. Used live in the header and as a still beside each message.

### `LunarisAvatar` <sub>component</sub>

```ts
function LunarisAvatar({ size = 48 }: { size?: number })
```

The active companion's live portrait, reflecting their current mood.

---

## src/features/lunaris/LunarisHead.tsx

[Source](../src/features/lunaris/LunarisHead.tsx)

### `LunarisHead` <sub>component</sub>

```ts
function LunarisHead()
```

Lunaris's face, from her title art, filling whatever frame it's in: her
portrait in the companion window, the stamps beside messages, the peek tab.
One picture for every mood; the frame shows the mood (lunaris.css).

---

## src/features/lunaris/TitleArt.tsx

[Source](../src/features/lunaris/TitleArt.tsx)

### `TitleArt` <sub>component</sub>

```ts
function TitleArt({ className }: { className?: string })
```

Inkwell's title art: Lunaris on her bed, writing. It fills the box it's put
in from the bottom, cropped at the sides around her when that's narrow, and
its edges fade into whatever is behind. A picture only, hidden from screen
readers. Each time she appears there's an even chance she has kicked her
socks off (they're on the bed by her arm); a click changes it.

---

## src/features/lunaris/avatarStore.ts

[Source](../src/features/lunaris/avatarStore.ts)

### `AvatarMood` <sub>type</sub>

```ts
type AvatarMood = 'idle' | 'listening' | 'thinking' | 'talking' | 'happy' | 'concerned' | 'curious' | 'focused'
```

Lunaris's presentation state. The AI layer only ever sets this state;
renderers (static portrait today, Live2D later) only ever read it.
That separation is what lets Live2D drop in without touching AI code.

### `useAvatarStore` <sub>const</sub>

```ts
const useAvatarStore
```

Current mood. Written by the AI layer, read by avatar renderers.

---

## src/features/lunaris/companion.ts

[Source](../src/features/lunaris/companion.ts)

Companions: who sits in the companion window. Lunaris is the flagship and
the default; Minimal is a plain assistant for writers who'd rather not have
a character; writers can also write their own.

A companion is data. The writer controls identity and tone (name, greeting,
personality, sample lines); the craft rules underneath are fixed and come
last in the prompt, so no personality can make the companion invent facts
that contradict the story notes or slip mannerisms into prose.

### `CompanionLook` <sub>type</sub>

```ts
type CompanionLook = 'lunaris' | 'initial' | 'none'
```

How a companion's portrait is drawn:
- `lunaris`: the drawing of Lunaris (until her art and Live2D arrive);
- `initial`: the first letter of the name in the companion's color;
- `none`: no portrait (Minimal).

### `Companion` <sub>interface</sub>

```ts
interface Companion {
  id: string
  name: string
  /** One line for the picker. */
  tagline: string
  /** What they say first, in an empty conversation. */
  greeting: string
  /** Who they are and how they talk, in the writer's words. Shapes tone only. */
  personality: string
  /** A few lines in their voice (optional; small models copy examples better than descriptions). */
  sampleLines: string
  look: CompanionLook
  /** Their color in the window (a CSS color; `var(--field-lunaris)` follows the skin). */
  color: string
  /** Ships with Inkwell (read-only; editing makes a copy). */
  stock?: boolean
}
```

A companion. Stock ones ship with Inkwell; the writer's own are saved per machine.

### `PERSONALITY_MAX` <sub>const</sub>

```ts
const PERSONALITY_MAX = 1500
```

Longest personality (and sample lines) allowed: small local models need their context for the story.

### `CRAFT_RULES` <sub>const</sub>

```ts
const CRAFT_RULES: readonly string[]
```

The craft rules every companion follows, whatever their personality.

### `LUNARIS` <sub>const</sub>

```ts
const LUNARIS: Companion
```

Lunaris: the flagship companion.

### `MINIMAL` <sub>const</sub>

```ts
const MINIMAL: Companion
```

Minimal: a plain assistant, no character.

### `STOCK_COMPANIONS` <sub>const</sub>

```ts
const STOCK_COMPANIONS: readonly Companion[] = [LUNARIS, MINIMAL]
```

Companions that ship with Inkwell. The first is the default.

### `companionPrompt` <sub>function</sub>

```ts
function companionPrompt(c: Companion): string
```

The system prompt's opening for a companion: their identity, sample lines, then the fixed rules.

### `copyCompanion` <sub>function</sub>

```ts
function copyCompanion(from: Companion, id: string): Companion
```

A writer's own copy of a companion, to edit.

### `staleStockName` <sub>function</sub>

```ts
function staleStockName(c: Companion): string | null
```

A stock companion's name still in a writer's companion's text after a
rename (copied from Lunaris, renamed Wren, greeting still says "I'm
Lunaris"), or null. Lets the editor offer to swap it.

### `renameInText` <sub>function</sub>

```ts
function renameInText(c: Companion, from: string, to: string): Pick<Companion, 'greeting' | 'personality' | 'sampleLines'>
```

Replace one name with another, as a whole word, in a companion's text.

### `readCompanions` <sub>function</sub>

```ts
function readCompanions(v: unknown): Companion[]
```

Saved companions, keeping only well-formed ones (with lengths capped).

### `moodOfReply` <sub>function</sub>

```ts
function moodOfReply(text: string, opts: { prose?: boolean; error?: boolean } = {}): AvatarMood
```

The mood a finished reply is stamped with: what the companion looked like
when they sent it. Mannerisms in asterisks win (*grins* → happy), then the
kind of reply.

---

## src/features/lunaris/companionStore.ts

[Source](../src/features/lunaris/companionStore.ts)

### `useCompanionStore` <sub>const</sub>

```ts
const useCompanionStore
```

Which companion is in the window, and the writer's own companions. Saved per machine.

### `useActiveCompanion` <sub>function</sub>

```ts
function useActiveCompanion(): Companion
```

The active companion, kept up to date.

---

## src/features/lunaris/fieldReactions.ts

[Source](../src/features/lunaris/fieldReactions.ts)

Lunaris's moods, shown in the background field (when the skin has one and
the writer hasn't turned reactions off). Imported once by the app shell.

- thinking: slow wave fronts sweep out from her panel toward the page
- talking: gentle ripples from her avatar while the reply streams
- happy: one brighter ripple when she's done
- concerned: a hot flash when something went wrong

---

## src/features/lunaris/live/LivePortrait.tsx

[Source](../src/features/lunaris/live/LivePortrait.tsx)

### `LivePortrait` <sub>component</sub>

```ts
function LivePortrait({ mood, size }: { mood: AvatarMood; size: number })
```

A still of live Lunaris's face at a mood, for the header and the stamps
beside messages. Stills come from the stage's model (made once per mood and
kept); until it's on screen, or when it isn't, her picture stands in.

---

## src/features/lunaris/live/LiveStage.tsx

[Source](../src/features/lunaris/live/LiveStage.tsx)

### `LiveStage` <sub>component</sub>

```ts
function LiveStage({ mood, variant = 'panel' }: { mood: AvatarMood | string; variant?: 'panel' | 'welcome' })
```

Lunaris, live. In the companion window (`panel`, head to waist) she
breathes and blinks, shows the mood the AI layer sets, babbles while a
reply streams, and looks at the message box while the writer types to her.
On the welcome screen (`welcome`, full body) she shows the mood it gives
her and looks where it points (`useLiveAvatar`'s element). Loaded lazily,
so the player costs nothing while the test is off.

---

## src/features/lunaris/live/liveAvatar.ts

[Source](../src/features/lunaris/live/liveAvatar.ts)

Lunaris drawn live with her Vis Anima model (a test, off by default:
Settings → Companion). The stage in the companion window owns the one
`<vis-anima>` element; her portraits beside messages ask it for stills, so
they show the same face. Like every renderer, it only reads the mood from
avatarStore and never sets it.

The model is `public/companion/lunaris.anima`, saved from Vis Anima Studio.

### `LIVE_MODEL_URL` <sub>const</sub>

```ts
const LIVE_MODEL_URL = `${import.meta.env.BASE_URL}companion/lunaris.anima`
```

Where her model is served from (the app's `public/` folder).

### `STAGE_VIEW` <sub>const</sub>

```ts
const STAGE_VIEW: ViewOptions = { zoom: 2.3, panX: 0, panY: -0.55 }
```

How the stage frames her: head to waist, ears in. Tuned for her current
model (pan is in its units, up being negative); retune if the model changes.

### `WELCOME_VIEW` <sub>const</sub>

```ts
const WELCOME_VIEW: ViewOptions = { zoom: 1, panX: 0, panY: 0 }
```

How the welcome screen frames her: the whole figure.

### `LiveStatus` <sub>type</sub>

```ts
type LiveStatus = { kind: 'off' } | { kind: 'loading' } | { kind: 'ready' } | { kind: 'failed'; reason: string }
```

Where the live model stands: loading, on screen, or failed (with why).

### `useLiveAvatar` <sub>const</sub>

```ts
const useLiveAvatar = create<LiveState>()(() => ({ element: null, status: { kind: 'off' } }))
```

The live model's element and status, for the stage and the portraits.

### `liveWanted` <sub>function</sub>

```ts
function liveWanted(enabled: boolean, look: CompanionLook): boolean
```

Whether to draw the companion live: the test is on and the companion wears Lunaris's look.

### `canDrawLive` <sub>function</sub>

```ts
function canDrawLive(): boolean
```

Whether this webview can draw the model at all (it needs WebGL2). Asked once
per session, and the test context is released at once: a page gets only so
many live WebGL contexts, and past that the browser drops the oldest (which
was taking the player's portrait renderer with it, so her stills fell back
to the drawing).

### `stageMood` <sub>function</sub>

```ts
function stageMood(mood: AvatarMood, writerTyping: boolean): AvatarMood
```

The mood the live model shows. While the writer is typing to her and she
has nothing else going on, she listens: steadier, eyes on the writer, ears up.

### `failureReason` <sub>function</sub>

```ts
function failureReason(e: unknown): string
```

The error's message, for the stage's failure line.

---

## src/features/markdownSync/MarkdownSyncDialog.tsx

[Source](../src/features/markdownSync/MarkdownSyncDialog.tsx)

### `MarkdownSyncDialog` <sub>component</sub>

```ts
function MarkdownSyncDialog()
```

File → Markdown folder…: keep every chapter as a Markdown file in the
project's folder, and settle the files changed in another editor.

### `MarkdownChangedLine` <sub>component</sub>

```ts
function MarkdownChangedLine()
```

The binder's quiet line when chapter files were changed in another editor.

---

## src/features/markdownSync/markdown.ts

[Source](../src/features/markdownSync/markdown.ts)

A chapter as a Markdown file, and back: the two halves of the Markdown
folder (markdownSync.ts). Pure, and made to round-trip: a chapter written
out and read back has the same text, styling and structure, its scene
breaks and notes keeping their ids (matched in order).

The file: a little front matter (the chapter's id, status and synopsis),
`# Title`, then the text. Italics `*…*`, bold `**…**`, strike `~~…~~`,
underline `<u>…</u>`, code, links, headings (`##` and down), quotes, lists,
code blocks, scene breaks as `* * *`, line breaks as a `\` at the line's
end, notes as footnotes (`[^1]`, defined at the end), pictures as
`![description](id)`, new pages as `<!-- new page -->`. Comments aren't
written: Markdown has nowhere to keep them.

### `ChapterFile` <sub>interface</sub>

```ts
interface ChapterFile {
  id: Id
  title: string
  status: ChapterStatus
  synopsis: string
  content: JSONContent
}
```

A chapter's parts that go in its file.

### `ReadChapter` <sub>interface</sub>

```ts
interface ReadChapter {
  /** The chapter id in the front matter. */
  id?: Id
  title?: string
  status?: ChapterStatus
  synopsis?: string
  content: JSONContent
}
```

What a file says, read back. Missing parts weren't in the file.

### `chapterToMarkdown` <sub>function</sub>

```ts
function chapterToMarkdown(chapter: ChapterFile): string
```

A chapter as its Markdown file.

### `markdownToChapter` <sub>function</sub>

```ts
function markdownToChapter(markdown: string, current?: JSONContent): ReadChapter
```

Read a chapter's Markdown file. `current` is the chapter's text as Inkwell
has it: its scene breaks and notes give their ids back, in order.

---

## src/features/markdownSync/markdownSyncStore.ts

[Source](../src/features/markdownSync/markdownSyncStore.ts)

Running the Markdown folder: after each save (and when Inkwell's window
comes back into focus, to notice edits made elsewhere), the folder is
brought up to date by the plan in syncPlan.ts. Chapters whose files were
changed in another editor wait for the writer: bring the file's text in (a
snapshot of Inkwell's is taken first), or keep Inkwell's (the file is
written over).

### `useMarkdownSyncStore` <sub>const</sub>

```ts
const useMarkdownSyncStore
```

The Markdown folder's state (MarkdownSyncDialog.tsx shows it).

### `syncMarkdown` <sub>function</sub>

```ts
function syncMarkdown(overwrite: Iterable<Id> = []): Promise<void>
```

Bring the Markdown folder up to date with the open project, if it has one
turned on. Calls made while one runs fold into a single run after it.
- `overwrite`: Chapters to write even though their files were changed outside.

### `setMarkdownSync` <sub>function</sub>

```ts
async function setMarkdownSync(on: boolean): Promise<void>
```

Turn the Markdown folder on or off for the open project (off leaves the files as they are).

### `bringInMarkdown` <sub>function</sub>

```ts
async function bringInMarkdown(chapterId: Id): Promise<void>
```

Bring a file changed in another editor into its chapter: its text, and its
title, status and synopsis if the file says them. Inkwell's text is kept as
a snapshot first.

### `keepInkwellText` <sub>function</sub>

```ts
async function keepInkwellText(chapterId: Id): Promise<void>
```

Keep Inkwell's text for a chapter whose file was changed elsewhere: the file is written over.

### `startMarkdownSync` <sub>function</sub>

```ts
function startMarkdownSync(): () => void
```

Keep the Markdown folder in step: after every save, when a project is opened
or saved somewhere new, and when the window comes back into focus.
- **Returns:** a function that stops it.

---

## src/features/markdownSync/syncFolder.ts

[Source](../src/features/markdownSync/syncFolder.ts)

The Markdown folder itself: `markdown/` inside the project's folder on the
desktop (so it's written wherever the project may be, and goes along into
version control with it), or a slot in this browser's storage in the
browser preview.

### `MARKDOWN_FOLDER` <sub>const</sub>

```ts
const MARKDOWN_FOLDER = 'markdown'
```

The folder's name, inside the project's folder.

### `SyncFolder` <sub>interface</sub>

```ts
interface SyncFolder {
  /** Where it is, to show the writer. */
  where: string
  /** The names of the files in it ([] when it doesn't exist yet). */
  list(): Promise<string[]>
  /** A file's text, or null when there's no such file (or it can't be read). */
  read(name: string): Promise<string | null>
  write(name: string, text: string): Promise<void>
  /** Remove a file (nothing if it's already gone). */
  remove(name: string): Promise<void>
}
```

Reading and writing the files of the Markdown folder, by name.

### `syncFolderFor` <sub>function</sub>

```ts
function syncFolderFor(location: string): SyncFolder
```

The Markdown folder of the project at `location`.

---

## src/features/markdownSync/syncPlan.ts

[Source](../src/features/markdownSync/syncPlan.ts)

The Markdown folder's bookkeeping, pure: which files to write, rename and
remove after a save, and which were changed in another editor (those are
never overwritten; the writer brings them in or keeps Inkwell's).

A manifest kept in the folder (`.inkwell-sync.json`) lists the files Inkwell
wrote, the chapter each holds and a hash of what was written. A file that's
not in it is someone else's and is never touched; one whose text no longer
matches its hash was changed outside Inkwell.

### `MANIFEST` <sub>const</sub>

```ts
const MANIFEST = '.inkwell-sync.json'
```

The manifest's file name, in the Markdown folder.

### `Manifest` <sub>interface</sub>

```ts
interface Manifest {
  version: 1
  files: Record<string, { chapter: Id; hash: string }>
}
```

What Inkwell wrote: file name to the chapter it holds and a hash of its text.

### `ChangedFile` <sub>interface</sub>

```ts
interface ChangedFile {
  name: string
  chapterId: Id
  text: string
}
```

A file changed in another editor since Inkwell wrote it.

### `SyncPlan` <sub>interface</sub>

```ts
interface SyncPlan {
  writes: { name: string; text: string }[]
  removes: string[]
  manifest: Manifest
  /** Files changed outside Inkwell, for chapters still in the book (left as they are). */
  changed: ChangedFile[]
}
```

What to do to the folder, and the manifest afterwards.

### `emptyManifest` <sub>function</sub>

```ts
const emptyManifest = (): Manifest => …
```

An empty manifest.

### `readManifest` <sub>function</sub>

```ts
function readManifest(text: string | null): Manifest
```

A manifest read from the folder, or an empty one if it's missing or unreadable.

### `normalizeText` <sub>function</sub>

```ts
const normalizeText = (text: string) => …
```

Text as compared: line endings and trailing spaces don't count (editors change them freely).

### `hashText` <sub>function</sub>

```ts
function hashText(text: string): string
```

A short hash of a text (cyrb53), after normalizing it.

### `fileNameFor` <sub>function</sub>

```ts
function fileNameFor(index: number, title: string, count: number): string
```

A file name for a chapter: its place and title ("03 The Glass Marsh.md"), safe on every system.

### `markdownOf` <sub>function</sub>

```ts
function markdownOf(project: Pick<Project, 'chapters'>, chapterId: Id): string
```

A chapter's file, as Inkwell would write it now.

### `sameAsChapter` <sub>function</sub>

```ts
function sameAsChapter(text: string, project: Pick<Project, 'chapters'>, chapterId: Id): boolean
```

Whether a file says the same as Inkwell's version of the chapter, once read
(so a change of spacing or line endings, or a re-save in another editor,
isn't a change).

### `planSync` <sub>function</sub>

```ts
function planSync(project: Pick<Project, 'chapters' | 'chapterOrder'>, manifest: Manifest, present: Map<string, string | null>, overwrite: ReadonlySet<Id> = new Set()): SyncPlan
```

Plan a sync. `present` is every .md file in the folder by name, with its
text (null when it couldn't be read). Chapters in `overwrite` are written
even if their file was changed outside (the writer chose Inkwell's).

---

## src/features/memory/MemorySettings.tsx

[Source](../src/features/memory/MemorySettings.tsx)

### `MemorySettings` <sub>component</sub>

```ts
function MemorySettings({ name }: { name: string })
```

Settings → Companion → Memory: memory on or off, what she remembers (to
change or forget, one at a time or all at once), and keeping this book's
conversation between sessions.

---

## src/features/memory/keptChat.ts

[Source](../src/features/memory/keptChat.ts)

Keeping a book's companion conversation (opt-in, per book: Settings →
Companion → Memory). Off, the conversation lives only while Inkwell is
open, as before. On, it's written to the book's `chat.json` (encrypted with
the book) and comes back when the book is opened; turning it off deletes
the file. Leaving a book whose chat is kept clears the panel, so one book's
conversation never shows in another. Imported once by the app shell.

### `KEPT_TURNS` <sub>const</sub>

```ts
const KEPT_TURNS = 200
```

Most turns kept in chat.json: the latest ones.

### `turnsToKeep` <sub>function</sub>

```ts
function turnsToKeep(turns: ConversationTurn[]): ConversationTurn[]
```

Turns as they're kept: finished, not errors, the latest KEPT_TURNS, and the one with the note of what came before (ai/chatNote.ts).

### `keptTurns` <sub>function</sub>

```ts
function keptTurns(raw: unknown[]): ConversationTurn[]
```

Turns read back from chat.json: only well-formed ones.

### `saveNow` <sub>function</sub>

```ts
async function saveNow(): Promise<void>
```

Write the open book's conversation now, if it's kept.

---

## src/features/memory/memory.ts

[Source](../src/features/memory/memory.ts)

Companion memory, the pure parts. Off unless the writer turns it on
(Settings → Companion → Memory). Nothing is remembered on its own: the
companion offers a "remember" action, shown as a card the writer
confirms, or the writer adds one in Settings. Two places:

- **this book** (`Project.memories`, in project.json, so it moves and is
  encrypted with the book): "Mira's arc is about forgiveness";
- **you** (memoryStore.ts, on this computer only): "British spelling",
  "be blunt about pacing".

Memories go into her background for the chat only (not asides, read-
throughs or wrap-ups), with the instruction to use them, never recite
them or bring them up unasked.

### `MemoryPlace` <sub>type</sub>

```ts
type MemoryPlace = 'book' | 'you'
```

Where a memory is kept: with the book, or with you (every book).

### `MEMORY_MAX_CHARS` <sub>const</sub>

```ts
const MEMORY_MAX_CHARS = 300
```

Longest memory kept, in characters: a line or two, not a transcript.

### `MEMORY_LIMIT` <sub>const</sub>

```ts
const MEMORY_LIMIT = 50
```

Most memories kept in each place; the oldest go first.

### `cleanMemory` <sub>function</sub>

```ts
function cleanMemory(text: string): string
```

A memory's text tidied: one line, trimmed, at most MEMORY_MAX_CHARS. Empty when there's nothing to keep.

### `withMemory` <sub>function</sub>

```ts
function withMemory(list: CompanionMemory[], text: string, now = Date.now(), id: string = crypto.randomUUID()): CompanionMemory[]
```

`list` with `text` remembered: added last, unless the same thing is already
there (then unchanged). The oldest go past MEMORY_LIMIT.

### `withEdited` <sub>function</sub>

```ts
function withEdited(list: CompanionMemory[], id: string, text: string): CompanionMemory[]
```

`list` with one memory's text changed (an empty text forgets it).

### `memoryPrompt` <sub>function</sub>

```ts
function memoryPrompt(book: CompanionMemory[], you: CompanionMemory[]): string
```

The system-prompt section with what she remembers, or '' when there's
nothing. Says plainly how to use it: quietly, never as a recap.

### `REMEMBER_HINT` <sub>const</sub>

```ts
const REMEMBER_HINT
```

The system-prompt line that says she can offer to remember things (memory on).

---

## src/features/memory/memoryStore.ts

[Source](../src/features/memory/memoryStore.ts)

### `useMemoryStore` <sub>const</sub>

```ts
const useMemoryStore
```

The "about you" memories (the book's are in the project). See memory.ts.

### `remember` <sub>function</sub>

```ts
function remember(place: MemoryPlace, text: string): boolean
```

Remember `text` about this book or about you. @returns false when there was nothing new to keep.

### `editMemory` <sub>function</sub>

```ts
function editMemory(place: MemoryPlace, id: string, text: string): void
```

Change a memory's text; an empty text forgets it.

### `forgetMemory` <sub>function</sub>

```ts
function forgetMemory(place: MemoryPlace, id: string): void
```

Forget one memory.

### `forgetEverything` <sub>function</sub>

```ts
function forgetEverything(): void
```

Forget everything about you, and everything about the open book.

### `memoryContext` <sub>function</sub>

```ts
function memoryContext(): string
```

The memory section of the chat's system prompt: '' when memory is off or empty.

---

## src/features/names/NameHelperDialog.tsx

[Source](../src/features/names/NameHelperDialog.tsx)

### `NameHelperDialog` <sub>component</sub>

```ts
function NameHelperDialog()
```

The name helper (Story → World → Name helper), when open.

---

## src/features/names/nameHelper.ts

[Source](../src/features/names/nameHelper.ts)

The name helper: names that fit a culture or place, suggested by the model
and kept on the ideas board if the writer likes them. The pure parts: the
prompt and reading the reply.

### `NameFor` <sub>type</sub>

```ts
type NameFor = 'person' | 'place' | 'thing' | 'group'
```

What the names are for.

### `NAME_FOR` <sub>const</sub>

```ts
const NAME_FOR: readonly { value: NameFor; label: string }[]
```

The choices for "a name for", in menu order.

### `KIND_FOR` <sub>const</sub>

```ts
const KIND_FOR: Record<NameFor, CodexKind> = { person: 'character', place: 'location', thing: 'item', group: 'faction' }
```

The codex kind a name for this becomes, when it's promoted.

### `NameIdea` <sub>interface</sub>

```ts
interface NameIdea {
  name: string
  note: string
}
```

One suggestion: the name, and a few words on why it fits.

### `NameRequest` <sub>interface</sub>

```ts
interface NameRequest {
  for: NameFor
  /** The culture, place or people the names should fit ("Hollowmere, a drowned marsh town"). */
  fits: string
  /** How they should sound ("harsh, old, short"). Optional. */
  feel: string
  count: number
}
```

What the writer asked for.

### `NAMES_MAX` <sub>const</sub>

```ts
const NAMES_MAX = 12
```

Most suggestions in one go.

### `entryFor` <sub>function</sub>

```ts
function entryFor(project: Project, fits: string): CodexEntry | undefined
```

A codex entry whose name or alias is what the writer typed into "fits", if any.

### `nameMessages` <sub>function</sub>

```ts
function nameMessages(project: Project, req: NameRequest, avoid: string[] = []): ChatMessage[]
```

The messages for one request.
- `avoid`: Names to steer clear of: the story's own, and ones already suggested.

### `parseNames` <sub>function</sub>

```ts
function parseNames(reply: string, avoid: string[] = []): NameIdea[]
```

Read the reply into names, dropping repeats (of each other, of the story's
names, of `avoid`) and malformed items. Accepts a bare array, `{ "names": [...] }`,
or plain strings.
@throws if no JSON can be found at all.

### `ideaText` <sub>function</sub>

```ts
function ideaText(idea: NameIdea): string
```

A name as an idea card's text: the name, then its note.

---

## src/features/names/nameHelperStore.ts

[Source](../src/features/names/nameHelperStore.ts)

### `useNameHelperStore` <sub>const</sub>

```ts
const useNameHelperStore
```

Whether the name helper is open, and what it opens with.

---

## src/features/navigation/history.ts

[Source](../src/features/navigation/history.ts)

Back and forward, worked out without stores: the places the writer has
been this session, like a browser's history. A place is a chapter in the
writing view (with where the caret was), the canvas (with where it was
looking and the card that was open or jumped to), or one of the other
views. historyStore.ts records them and goes back to them.

### `ViewPlace` <sub>type</sub>

```ts
type ViewPlace = 'outline' | 'timeline' | 'grid' | 'ideas' | 'layout' | 'read'
```

Views that are a place on their own (the writing view and canvas carry more).

### `Place` <sub>type</sub>

```ts
type Place =
  | { kind: 'chapter'; chapterId: Id; /** Where the caret was when they left. */ pos?: number }
  | {
      kind: 'canvas'
      /** The card that was open in the inspector or jumped to, if any. */
      entryId: Id | null
      /** Whether that card was open in the inspector (not just jumped to). */
      inspected: boolean
      /** Where the canvas was looking when they left. */
      viewport?: CanvasView
    }
  | { kind: 'view'; view: ViewPlace }
```

Somewhere the writer has been.

### `History` <sub>interface</sub>

```ts
interface History {
  back: Place[]
  current: Place | null
  forward: Place[]
}
```

Where the writer has been, where they are, and where they went back from.

### `NO_HISTORY` <sub>const</sub>

```ts
const NO_HISTORY: History = { back: [], current: null, forward: [] }
```

No history yet.

### `MAX_PLACES` <sub>const</sub>

```ts
const MAX_PLACES = 50
```

The most places kept behind (and ahead).

### `samePlace` <sub>function</sub>

```ts
function samePlace(a: Place | null, b: Place | null): boolean
```

Whether two places are the same spot (details like the caret aside).

### `visit` <sub>function</sub>

```ts
function visit(h: History, place: Place, { replace = false, max = MAX_PLACES } = {}): History
```

The history after going to `place`. The same spot again just updates the
current place; on the canvas, a card closed again (`entryId` null) or a
card replacing the bare canvas just arrived at doesn't make a new step
either (`replace`). Going somewhere new clears what's ahead.

### `refresh` <sub>function</sub>

```ts
function refresh(h: History, here: Place | null): History
```

Keep the details of where the writer is now on the current place: the
caret in the same chapter, or the camera anywhere on the canvas (a card
jumped to keeps the view the writer then moved to). With no current
place yet, `here` becomes it.

### `step` <sub>function</sub>

```ts
function step(h: History, dir: -1 | 1, exists: (p: Place) => boolean): { history: History; place: Place } | null
```

One step back (-1) or forward (1), skipping places that are gone
(`exists`: a deleted chapter, say). Null when there's nowhere to go.

---

## src/features/navigation/historyStore.ts

[Source](../src/features/navigation/historyStore.ts)

### `useHistoryStore` <sub>const</sub>

```ts
const useHistoryStore
```

Back and forward through the places visited this session: chapters (and
where the caret was), canvas spots and cards, and the other views (see
history.ts). Not saved; a different project starts afresh.

---

## src/features/navigation/useAdjacentChapters.ts

[Source](../src/features/navigation/useAdjacentChapters.ts)

### `adjacentChapterIds` <sub>function</sub>

```ts
function adjacentChapterIds(order: Id[], id: Id | null): { prev?: Id; next?: Id }
```

Ids before and after `id` in manuscript order (undefined at either end, or if `id` isn't found).

### `useAdjacentChapters` <sub>function</sub>

```ts
function useAdjacentChapters(id: Id | null): { prev?: Chapter; next?: Chapter }
```

React hook: the previous and next chapters around `id`, for the WriteView footer.

---

## src/features/navigation/useGlobalHotkeys.ts

[Source](../src/features/navigation/useGlobalHotkeys.ts)

### `HotkeyCommands` <sub>interface</sub>

```ts
interface HotkeyCommands {
  newProject: () => void
  openProject: () => void
  save: () => void
  exportManuscript: () => void
  commandPalette: () => void
}
```

App-level actions the shortcuts trigger, supplied by the shell.

### `useGlobalHotkeys` <sub>function</sub>

```ts
function useGlobalHotkeys(commands: HotkeyCommands)
```

Install the app-wide keyboard shortcuts: each press is matched against the
writer's current bindings (ui/keys/keymap.ts lists the commands and their
defaults). Escape also leaves focus mode when nothing else used it.

While a modal dialog is open it owns the keyboard: only Save still works.
App-level commands are passed in, so this feature doesn't depend on the shell.
The mouse's back and forward buttons go back and forward (historyStore.ts).

---

## src/features/notes/ChapterNotes.tsx

[Source](../src/features/notes/ChapterNotes.tsx)

### `ChapterNotes` <sub>component</sub>

```ts
function ChapterNotes({ content, editor }: { content: JSONContent | undefined; editor?: Editor })
```

The chapter's notes under its last line, numbered as in the prose. With an
editor, each opens its note for writing; without one (reading mode) they're
just listed.

---

## src/features/notes/NoteEditor.tsx

[Source](../src/features/notes/NoteEditor.tsx)

### `NoteEditor` <sub>component</sub>

```ts
function NoteEditor({ editor }: { editor: Editor })
```

The note editor: a small card under the note being written in.

---

## src/features/notes/menuContributions.ts

[Source](../src/features/notes/menuContributions.ts)

Notes in the manuscript's right-click menu: Edit and Delete when the
pointer is on a note. Imported once by the app shell.

---

## src/features/notes/noteEditorStore.ts

[Source](../src/features/notes/noteEditorStore.ts)

### `useNoteEditorStore` <sub>const</sub>

```ts
const useNoteEditorStore
```

Which note the note editor is open on.

---

## src/features/notes/noteNode.ts

[Source](../src/features/notes/noteNode.ts)

The note node: a numbered marker in the prose holding the note's text
(`attrs.text`), so a note moves, copies and undoes with its sentence.
Numbers come from a decoration (`data-n`), worked out again whenever the
chapter changes; the tooltip shows the note. Clicking a note, or Enter
while it's selected, opens the note editor (only where the page is
editable: reading mode just shows the tooltip).

### `findNote` <sub>function</sub>

```ts
function findNote(doc: PMNode, id: string): { pos: number; node: PMNode } | null
```

Where a note is in a document, or null.

### `noteIdsTransaction` <sub>function</sub>

```ts
function noteIdsTransaction(state: EditorState): Transaction | null
```

A transaction giving every note a unique id (a pasted copy gets a new one); null when they already are.

### `Note` <sub>const</sub>

```ts
const Note
```

A footnote or endnote (see the file comment). Part of `manuscriptSchema`.

### `insertNote` <sub>function</sub>

```ts
function insertNote(editor: Editor): boolean
```

Add a note after the selection (or at the cursor) and open it for writing.
It's added outside undo history: saving it with text makes the one undo
step (`saveNote`), and closing it empty takes it away again.

### `saveNote` <sub>function</sub>

```ts
function saveNote(editor: Editor, id: string, text: string, fresh = false)
```

Keep what was written in a note, as one undo step. Empty text removes the
note. A new note (`fresh`) is put back as a whole, so undo takes it away
in one go rather than leaving an empty marker.

### `removeNote` <sub>function</sub>

```ts
function removeNote(editor: Editor, id: string)
```

Delete a note (one undo step).

---

## src/features/notes/notes.ts

[Source](../src/features/notes/notes.ts)

Notes (footnotes and endnotes) in chapter content, without an editor.
A note is an inline `footnote` node carrying its own text; its number is
its place in the chapter, so numbers restart in every chapter. Where notes
go in the finished book (the foot of the page, the end of each chapter or
of the book) is chosen at export, not here.

### `NOTE` <sub>const</sub>

```ts
const NOTE = 'footnote'
```

The note node's name in the manuscript schema.

### `ChapterNote` <sub>interface</sub>

```ts
interface ChapterNote {
  id: string
  text: string
  /** Its number in the chapter, from 1. */
  n: number
}
```

One note in a chapter.

### `notesOf` <sub>function</sub>

```ts
function notesOf(content: JSONContent | undefined): ChapterNote[]
```

Every note in a chapter's content, numbered in reading order.

### `cleanNoteText` <sub>function</sub>

```ts
const cleanNoteText = (text: string) => …
```

A note's text tidied for keeping: one line, single spaces, trimmed.

### `noteTip` <sub>function</sub>

```ts
function noteTip(n: number, text: string, max = 280): string
```

The note's tooltip in the prose: its number and text, cut short when long.

---

## src/features/outline/OutlineView.tsx

[Source](../src/features/outline/OutlineView.tsx)

### `OutlineView` <sub>component</sub>

```ts
function OutlineView()
```

The outline: every chapter as an editable row (title, synopsis, status,
words against a target), its scenes folded under it, and the book's parts
as headings with their own totals. Drag a row's handle to
reorder. "One line each" (preference `outlineCompact`) folds every row down to
its title and synopsis side by side, to see the whole book at once. A structure (Story menu) shows beside it when turned on. Edits go
straight to the project, like the binder and the writing view.

---

## src/features/overview/OverviewBar.tsx

[Source](../src/features/overview/OverviewBar.tsx)

### `OverviewBar` <sub>component</sub>

```ts
function OverviewBar({ pageRef }: { pageRef: RefObject<HTMLDivElement | null> })
```

A thin bar beside the page showing the whole chapter at once: scene breaks
(lines across), comments and proofreading issues (middle), search hits
(right) and, if one is chosen, where a character is named (left), each at
the height it has on the page, with the part on screen shaded. Click a
mark to jump to it, or anywhere else to scroll there; right-click to pick
the character or hide the bar. Opt-in (Settings → Writing).

---

## src/features/overview/overview.ts

[Source](../src/features/overview/overview.ts)

The chapter overview bar's marks, worked out from the document without
any layout: scene breaks, comments, proofreading issues, search hits and
where one chosen codex entry is named. The bar (OverviewBar.tsx) places
them by where they land on the page.

### `OverviewKind` <sub>type</sub>

```ts
type OverviewKind = 'scene' | 'comment' | 'issue' | 'match' | 'current' | 'name'
```

What a mark on the bar stands for. `current` is the search hit the find bar is on.

### `OverviewMark` <sub>interface</sub>

```ts
interface OverviewMark {
  kind: OverviewKind
  from: number
  to: number
  label: string
}
```

One mark: what it is, where it is in the document and its tooltip.

### `OverviewSources` <sub>interface</sub>

```ts
interface OverviewSources {
  comments?: ProseComment[]
  issues?: ProofIssue[]
  matches?: FindMatch[]
  /** Index into `matches` of the current hit, or -1. */
  current?: number
  /** The entry whose appearances are shown. */
  entry?: Pick<CodexEntry, 'id' | 'kind' | 'name' | 'aliases'> | null
}
```

What the bar shows besides scene breaks; each part is optional.

### `nameRanges` <sub>function</sub>

```ts
function nameRanges(doc: PMNode, entry: Pick<CodexEntry, 'id' | 'kind' | 'name' | 'aliases'>): { from: number; to: number }[]
```

Where an entry's name or aliases appear in the document.

### `overviewMarks` <sub>function</sub>

```ts
function overviewMarks(doc: PMNode, sources: OverviewSources = {}): OverviewMark[]
```

Every mark for the bar, in document order.

### `PlacedMark` <sub>interface</sub>

```ts
interface PlacedMark extends OverviewMark {
  y: number
}
```

A mark placed on the bar, `y` pixels from its top.

### `Lane` <sub>type</sub>

```ts
type Lane = 0 | 1 | 2
```

The bar's lanes, left to right: names, comments and issues, search hits. Scene breaks span them all (null).

### `laneOf` <sub>function</sub>

```ts
const laneOf = (kind: OverviewKind): Lane | null => …
```

Which lane a kind of mark is drawn in (overview.css draws them 4px wide from 2, 6 and 10px).

### `laneAt` <sub>function</sub>

```ts
const laneAt = (x: number): Lane => …
```

The lane under a point `x` pixels from the bar's left edge.

### `markAt` <sub>function</sub>

```ts
function markAt(marks: PlacedMark[], lane: Lane, y: number, hit: number): PlacedMark | null
```

The mark a click at (`lane`, `y`) means: the nearest within `hit` pixels
in that lane (or a scene break), else the nearest in any lane; null if
none is that close.

### `thinMarks` <sub>function</sub>

```ts
function thinMarks(marks: PlacedMark[], gap = 3): PlacedMark[]
```

Drop marks that would sit on top of one of the same kind (within `gap`
pixels), keeping the first: a chapter naming someone forty times shouldn't
draw forty overlapping ticks. Expects marks sorted by `y`.

---

## src/features/overview/overviewStore.ts

[Source](../src/features/overview/overviewStore.ts)

### `useOverviewStore` <sub>const</sub>

```ts
const useOverviewStore
```

The overview bar's session state: which character it follows (chosen from
the bar's right-click menu). Not saved; cleared when the project changes or
the entry is deleted.

---

## src/features/parts/chapterDrag.ts

[Source](../src/features/parts/chapterDrag.ts)

### `DropSpot` <sub>type</sub>

```ts
type DropSpot = { id: Id; side: 'before' | 'after' | 'part' }
```

Where a dragged chapter would land: beside another chapter, or at the start of a part.

### `useChapterDrag` <sub>function</sub>

```ts
function useChapterDrag()
```

Dragging chapters by their rows, in the binder and the outline. Over a row's
upper half a chapter lands before it, over the lower half after it; over a
part's heading, at the start of that part. It joins the part it lands in.

---

## src/features/parts/partActions.ts

[Source](../src/features/parts/partActions.ts)

What the binder, the outline and the Story menu do with parts, each one undo step.

### `askNewPart` <sub>function</sub>

```ts
async function askNewPart()
```

Ask for a name and add a part at the end of the book.

### `askStartPart` <sub>function</sub>

```ts
async function askStartPart(chapterId: Id)
```

Ask for a name and start a part at a chapter.

### `moveChapterStep` <sub>function</sub>

```ts
const moveChapterStep = (chapterId: Id, by: -1 | 1) => …
```

Move a chapter one step up or down, across the edge of a part if it's there.

### `movePartStep` <sub>function</sub>

```ts
const movePartStep = (partId: Id, by: -1 | 1) => …
```

Move a part and its chapters one place up or down.

### `partMenu` <sub>function</sub>

```ts
function partMenu(part: Part): MenuEntry[]
```

The right-click menu of a part's heading.

---

## src/features/parts/parts.ts

[Source](../src/features/parts/parts.ts)

Parts (or acts): chapters grouped under headings of their own.

`Project.chapterOrder` stays the one reading order. A chapter names its part
(`Chapter.part`), and parts are always stretches of that order: a chapter
that names none, or one that would put the parts out of order, goes with the
chapter before it (`bookSections`). So code that only knows the order can
add and remove chapters without breaking anything. Chapters before the first
part (a prologue, say) are in none; a part may have no chapters yet.

Every change here takes the sections, moves things between them and writes
them back, which also puts right anything that had drifted. Pure.

### `Section` <sub>interface</sub>

```ts
interface Section {
  part: Part | null
  chapterIds: Id[]
}
```

A stretch of the book: a part and its chapters, or (`part: null`) the chapters before the first part.

### `bookSections` <sub>function</sub>

```ts
function bookSections(p: Book): Section[]
```

The book as its parts, in order. Chapters before the first part come first,
if there are any; a book without parts is one section.

### `partOf` <sub>function</sub>

```ts
const partOf = (p: Book, chapterId: Id): Part | null => …
```

The part a chapter is in, or null.

### `partName` <sub>function</sub>

```ts
const partName = (part: Pick<Part, 'title'>) => …
```

A part's name for a list or a page.

### `placeBeside` <sub>function</sub>

```ts
function placeBeside<P extends Book>(p: P, id: Id, targetId: Id, side: 'before' | 'after'): P
```

Move a chapter next to another, into its part.

### `placeInPart` <sub>function</sub>

```ts
function placeInPart<P extends Book>(p: P, id: Id, partId: Id): P
```

Move a chapter to the start of a part.

### `stepChapter` <sub>function</sub>

```ts
function stepChapter<P extends Book>(p: P, id: Id, by: -1 | 1): P | null
```

Move a chapter one step up (-1) or down (1): past its neighbour in the same
part, or over the edge into the next part without passing a chapter. Null
when there's nowhere to go.

### `addChapterTo` <sub>function</sub>

```ts
function addChapterTo<P extends Book>(p: P, chapter: Chapter, partId?: Id): P
```

A chapter added at the end of a part, or of the book.

### `newPart` <sub>function</sub>

```ts
const newPart = (title: string): Part => …
```

A new part.

### `addPart` <sub>function</sub>

```ts
const addPart = <P extends Book>(p: P, part: Part): P => …
```

Add a part, empty, at the end of the book.

### `startPartAt` <sub>function</sub>

```ts
function startPartAt<P extends Book>(p: P, chapterId: Id, part: Part): P
```

Start a part at a chapter: it takes that chapter and the ones after it in the part it was in.

### `renamePart` <sub>function</sub>

```ts
const renamePart = <P extends Book>(p: P, id: Id, title: string): P => …
```

Rename a part.

### `removePart` <sub>function</sub>

```ts
function removePart<P extends Book>(p: P, id: Id): P
```

Take a part away. Its chapters stay where they are, in the part before it.

### `movePart` <sub>function</sub>

```ts
function movePart<P extends Book>(p: P, id: Id, by: -1 | 1): P | null
```

Move a part, with its chapters, one place up (-1) or down (1) among the parts. Null when there's nowhere to go.

### `nextPartTitle` <sub>function</sub>

```ts
function nextPartTitle(before: string | undefined): string
```

A name to start from: the next after the part before it ("Act II" after "Act I"), else "Part One".

---

## src/features/parts/partsStore.ts

[Source](../src/features/parts/partsStore.ts)

### `usePartsStore` <sub>const</sub>

```ts
const usePartsStore
```

Which parts are folded, for this session.

---

## src/features/plotGrid/PlotGridView.tsx

[Source](../src/features/plotGrid/PlotGridView.tsx)

### `PlotGridView` <sub>component</sub>

```ts
function PlotGridView()
```

The plot grid, for planning: chapters down (under their parts), plot
threads across, and a note in each cell for what happens to that thread
there. The threads are the ones tagged on chapters and scenes: writing in a
cell tags its chapter, and a tag made anywhere else colors its cell here.

---

## src/features/plotGrid/moveInGrid.ts

[Source](../src/features/plotGrid/moveInGrid.ts)

### `leaveBy` <sub>function</sub>

```ts
function leaveBy(key: string, start: number, end: number, length: number): { row: number; column: number } | null
```

Which way an arrow key leaves a note's field, given the caret; null while there's text left to move through.

### `stepTo` <sub>function</sub>

```ts
function stepTo(at: { row: number; column: number }, by: { row: number; column: number }, rows: number, columns: number): { row: number; column: number } | null
```

The place `by` steps away in a grid of `rows` by `columns`, or null past its edge.

---

## src/features/pov/PovButton.tsx

[Source](../src/features/pov/PovButton.tsx)

### `PovButton` <sub>component</sub>

```ts
function PovButton({ chapterId, sceneKey, compact }: { chapterId: Id; sceneKey?: string; compact?: boolean })
```

Whose eyes a chapter, or one scene of it, is seen through: an eye and a
name. Click to choose someone else. With nobody chosen it's a faint
"+ Point of view" (just "+" and the eye on a compact scene row), shown on
hover where it's `compact`.

---

## src/features/pov/pov.ts

[Source](../src/features/pov/pov.ts)

Point of view: whose eyes a chapter is seen through, and any scene of it
that's seen through someone else's. Always a codex entry, by id. One that
has since been deleted counts as nobody, so undoing the delete brings the
point of view back with it. Pure, so the cards, outline, page and companion
share it.

### `povOf` <sub>function</sub>

```ts
function povOf(chapter: Seen, codex: Codex, sceneKey?: string): CodexEntry | undefined
```

Whose eyes were chosen for a chapter, or for one scene of it by key
(undefined for a scene that follows its chapter).

### `sceneEyes` <sub>function</sub>

```ts
function sceneEyes(chapter: Seen, codex: Codex, sceneKey: string): CodexEntry | undefined
```

Whose eyes a scene is really seen through: its own choice, else its chapter's.

### `chapterPovs` <sub>function</sub>

```ts
function chapterPovs(chapter: Seen & Pick<Chapter, 'content'>, codex: Codex): CodexEntry[]
```

Everyone a chapter is seen through, in the order its scenes come, each once.

### `setPov` <sub>function</sub>

```ts
function setPov(project: Project, chapterId: Id, entryId: Id | null, sceneKey?: string): Project
```

Choose whose eyes a chapter (or one scene, by key) is seen through; null for nobody's, or a scene that follows its chapter.

### `povChoices` <sub>function</sub>

```ts
function povChoices(project: Pick<Project, 'chapters' | 'codex'>): CodexEntry[]
```

Who a point of view can be picked from: whoever already has one in the book
(most chapters first), then the other characters, then entries of the
book's own kinds (a ship, a god). Unnamed entries are left out.

### `PovContext` <sub>interface</sub>

```ts
interface PovContext {
  /** Whose eyes, by id: their entries are always worth sending ("I" never says a name). */
  ids: Id[]
  /** One line: "Mira; Scene 2: The bridge, Voss". */
  text: string
}
```

What the companion is told about a chapter's point of view.

### `povContext` <sub>function</sub>

```ts
function povContext(chapter: Chapter, codex: Codex): PovContext | undefined
```

A chapter's point of view for the companion; undefined when none is chosen.

---

## src/features/pov/povActions.tsx

[Source](../src/features/pov/povActions.tsx)

### `povMenu` <sub>function</sub>

```ts
function povMenu(chapterId: Id, sceneKey?: string): MenuEntry[]
```

The menu for choosing whose eyes a chapter, or one scene of it, is seen through.

---

## src/features/project/NewProjectDialog.tsx

[Source](../src/features/project/NewProjectDialog.tsx)

### `NewProjectDialog` <sub>component</sub>

```ts
function NewProjectDialog()
```

Title, author, starting template and folder (Documents/Inkwell unless another is chosen) for a new project.

---

## src/features/project/RestoreDialog.tsx

[Source](../src/features/project/RestoreDialog.tsx)

### `RestoreDialog` <sub>component</sub>

```ts
function RestoreDialog()
```

The project's backups, newest first, with what each holds; restore one in
place of what's open. Restoring is one undo step (Ctrl+Z puts things back),
and never touches pictures, the word log or the dictionary.

---

## src/features/project/backups.ts

[Source](../src/features/project/backups.ts)

Rolling backups of a project: a copy of the whole project (minus picture
data, which stays in images/) written to `backups/` inside its folder after
a save, at most every BACKUP_EVERY_MS, plus one at the first save after
opening, so the state you opened is always kept. The last BACKUPS_KEPT
stay. Restoring one is a single undo step. Pure rules here; the repository
reads and writes the files.

### `BACKUP_EVERY_MS` <sub>const</sub>

```ts
const BACKUP_EVERY_MS = 10 * 60 * 1000
```

Time between backups while saving.

### `BACKUPS_KEPT` <sub>const</sub>

```ts
const BACKUPS_KEPT = 10
```

Backups kept; older ones are removed.

### `BackupInfo` <sub>interface</sub>

```ts
interface BackupInfo {
  /** File name without .json, e.g. 2026-12-02_1430-05. */
  name: string
  /** When it was taken. */
  takenAt: Date
}
```

One backup, as listed.

### `backupName` <sub>function</sub>

```ts
function backupName(at: Date): string
```

A backup's name for a moment (local time, sortable): `2026-12-02_1430-05`.

### `parseBackupName` <sub>function</sub>

```ts
function parseBackupName(name: string): Date | null
```

When a backup was taken, from its name; null for a name that isn't one.

### `backupDue` <sub>function</sub>

```ts
function backupDue(last: number | null, now: number): boolean
```

Whether a save now should also write a backup (`last` null: none yet this session).

### `backupsToRemove` <sub>function</sub>

```ts
function backupsToRemove(names: string[]): string[]
```

Backups to remove so only the newest BACKUPS_KEPT remain (names that aren't backups are left alone).

### `toBackup` <sub>function</sub>

```ts
function toBackup(project: Project): Project
```

What goes in a backup (or a tagged version): everything but the picture data (pictures stay as files in images/) and the companion's memories.

### `fromBackup` <sub>function</sub>

```ts
function fromBackup(backup: Project, current: Project): Project
```

A backup brought back into the open project: its story, with the open
project's pictures, word log and dictionary (a backup never takes those away),
the cover, the companion's memories and whether the chat is kept (never brought back),
every passage in the cuttings drawer, and in a series, the series' list of books as it is now.

---

## src/features/project/browseProjects.ts

[Source](../src/features/project/browseProjects.ts)

Choosing project folders with Inkwell's own browser (ui/files): project and
series folders are marked with their title and counts, read without opening
them and without any permission there yet: only the files that say what a
project is can be read before a folder is chosen (`peekProjectFile`).

### `folderNoteText` <sub>function</sub>

```ts
function folderNoteText(s: FolderSummary): string
```

What a folder's mark says: "The Ember Lantern · 3 chapters · 67 words", "Series · 2 books · …", "Encrypted project".

### `browsingFs` <sub>function</sub>

```ts
function browsingFs(peek: (path: string) => Promise<string | null>): Pick<ProjectFs, 'exists' | 'readTextFile'>
```

Reading for the browser's marks, through `peek` (the project's own files
only, null when missing): whether a file exists, and its text, each read
once.

### `ProjectPlaces` <sub>interface</sub>

```ts
interface ProjectPlaces {
  /** Documents/Inkwell. */
  projects: string
  describe: (dir: string) => Promise<FolderSummary | null>
}
```

Where projects usually live, for the browser's sidebar and starting place.

### `projectFolderRequest` <sub>function</sub>

```ts
function projectFolderRequest(title: string, places: ProjectPlaces, extra: Partial<FolderBrowseRequest> = {}): FolderBrowseRequest
```

The browser's request for a project folder: projects marked, starting in Documents/Inkwell.

### `browseForProject` <sub>function</sub>

```ts
function browseForProject(places: ProjectPlaces): Promise<string | null>
```

Choose a project or series to open: double-click one, or pick it and Open.
- **Returns:** its folder, or null if cancelled.

---

## src/features/project/history.ts

[Source](../src/features/project/history.ts)

Undo and redo for the project (everything but the prose, which the editor
undoes itself). Each step keeps the project as it was before the change;
projects are updated immutably, so a step shares almost everything with its
neighbours and costs little.

What makes one step:
- everything a single action does at once (a new card's entry and its place
  on the canvas), because changes in the same tick join the open step;
- typing in one field: changes with the same `key` within MERGE_MS join;
- a new card and the name you then give it: the canvas marks the step to
  carry on (`carryOn`), and the next change joins it whenever it comes.

What undo never touches: chapter prose, its pictures and word counts (the
editor's own undo owns them, and rolling them back would lose typing), today's word log,
the spelling dictionary, and the companion's memories. Passages in the
cuttings drawer come back if they were deleted, but are never taken away.

### `Step` <sub>interface</sub>

```ts
interface Step {
  project: Project
  label: string
  /** Changes with the same key close together join one step (typing in one field). */
  key?: string
  /** When it was last added to (ms). */
  at: number
  /** The next change joins this step whatever its key or timing (a new card, then its name). */
  carryOn?: boolean
}
```

One undoable change: the project before it, and what to call it ("Undo delete chapter").

### `History` <sub>interface</sub>

```ts
interface History {
  past: Step[]
  future: Step[]
}
```

The undo and redo stacks, most recent last.

### `HISTORY_LIMIT` <sub>const</sub>

```ts
const HISTORY_LIMIT = 100
```

Steps kept.

### `MERGE_MS` <sub>const</sub>

```ts
const MERGE_MS = 1500
```

Same-key changes this close together are one step.

### `emptyHistory` <sub>function</sub>

```ts
const emptyHistory = (): History => …
```

An empty history (a project just opened).

### `record` <sub>function</sub>

```ts
function record(h: History, before: Project, label: string, opts: { key?: string; now: number; sameTick: boolean }): History
```

Record a change. `before` is the project before it; `sameTick` says this
change comes in the same synchronous action as the last one recorded.

### `carryOn` <sub>function</sub>

```ts
function carryOn(h: History): History
```

Let the next change join the latest step (see `carryOn`).

### `keepLive` <sub>function</sub>

```ts
function keepLive(target: Project, live: Project): Project
```

`target` with what undo never touches taken from `live`: chapter prose and
word counts (for chapters in both), today's word log, the dictionary, and
the companion's memories and kept chat (forgotten stays forgotten). A
chapter that has writing but isn't in `target` (undoing "add chapter" after
writing in it) stays, where it is in the order: undo never takes prose away,
nor a passage from the cuttings. What was decided about an editor's changes
goes with the prose, so it stays too.

### `settle` <sub>function</sub>

```ts
function settle(h: History): History
```

End a step's carry-on without adding to it (a new card kept as it was made).

### `undo` <sub>function</sub>

```ts
function undo(h: History, live: Project): { project: Project; history: History; label: string } | null
```

Step back: the project to show, and the history after. Null when there's nothing to undo.

### `redo` <sub>function</sub>

```ts
function redo(h: History, live: Project): { project: Project; history: History; label: string } | null
```

Step forward again. Null when there's nothing to redo.

---

## src/features/project/projectFiles.ts

[Source](../src/features/project/projectFiles.ts)

The file access the project repository uses, with encryption in it: a
file under an unlocked encrypted project is sealed as it's written and
opened as it's read (features/encryption/keyring.ts says which folders).
Plain files read as they are, so a project half-way through being
encrypted or decrypted still opens.

### `FsEntry` <sub>interface</sub>

```ts
interface FsEntry {
  name: string
  isFile: boolean
  isDirectory: boolean
}
```

A folder entry.

### `ProjectFs` <sub>interface</sub>

```ts
interface ProjectFs {
  exists(path: string): Promise<boolean>
  mkdir(path: string, options?: { recursive?: boolean }): Promise<void>
  readDir(path: string): Promise<FsEntry[]>
  remove(path: string): Promise<void>
  readFile(path: string): Promise<Uint8Array>
  writeFile(path: string, data: Uint8Array): Promise<void>
  readTextFile(path: string): Promise<string>
  writeTextFile(path: string, text: string): Promise<void>
}
```

The file operations the repository needs (Tauri's fs plugin has them all).

### `LockedError` <sub>class</sub>

```ts
class LockedError
```

Reading a sealed file of a project that isn't unlocked.

### `RenamingFs` <sub>interface</sub>

```ts
interface RenamingFs extends ProjectFs {
  rename(from: string, to: string): Promise<void>
}
```

What `atomicWrites` needs on top of a ProjectFs: replacing a file by renaming another over it.

### `SAVING_SUFFIX` <sub>const</sub>

```ts
const SAVING_SUFFIX = '.saving'
```

The end of a file's name while it's being written (see `atomicWrites`).

### `atomicWrites` <sub>function</sub>

```ts
function atomicWrites(fs: RenamingFs): ProjectFs
```

`fs` whose writes are all-or-nothing: each file is written beside itself
(`name.saving`), then renamed over the old one, so a crash or power cut
mid-save leaves the old version or the new one, never half a file. When the
rename can't happen (another program holding the file, say), it writes in
place instead, as before.

### `ENCRYPTION_FILE` <sub>const</sub>

```ts
const ENCRYPTION_FILE = 'encryption.json'
```

The name of the file that says a folder is encrypted.

### `sealedFs` <sub>function</sub>

```ts
function sealedFs(fs: ProjectFs, keyFor: (path: string) => ProjectKey | null = keyForPath): ProjectFs
```

`fs` with encryption: files are sealed with the key of the encrypted
project they're in, if it's unlocked.
- `keyFor`: Which key a path takes (the keyring's, unless testing).

### `readEncryptionFile` <sub>function</sub>

```ts
async function readEncryptionFile(fs: ProjectFs, root: string): Promise<EncryptionHeader | null>
```

A folder's `encryption.json`, or null when it isn't encrypted.

### `projectFilesIn` <sub>function</sub>

```ts
async function projectFilesIn(fs: ProjectFs, root: string): Promise<string[]>
```

Every file of the project (or series) in `root`: its own files, its data folders, and each book in books/.

### `rewriteProjectFiles` <sub>function</sub>

```ts
async function rewriteProjectFiles(fs: ProjectFs, root: string, from: CryptoKey | null, to: CryptoKey | null): Promise<void>
```

Write every file of the project in `root` again, opened with `from` and
sealed with `to` (null: plain), to turn encryption on or off.
- `fs`: Plain file access (not `sealedFs`).
@throws if a sealed file can't be opened with `from`.

---

## src/features/project/projectStore.ts

[Source](../src/features/project/projectStore.ts)

### `SaveState` <sub>type</sub>

```ts
type SaveState = 'unsaved' | 'dirty' | 'saving' | 'saved' | 'error'
```

Save indicator states. `unsaved` means the project has no folder yet.

### `AUTOSAVE_MS` <sub>const</sub>

```ts
const AUTOSAVE_MS = 1500
```

Autosave: this long after the last change…

### `AUTOSAVE_MAX_MS` <sub>const</sub>

```ts
const AUTOSAVE_MAX_MS = 10_000
```

…but never later than this after the first unsaved one, however steadily you type.

### `useProjectStore` <sub>const</sub>

```ts
const useProjectStore
```

The open project and every change to it. All edits go through `mutate`,
which records an undo step and schedules an autosave 1.5 s after the last change
(and no more than 10 s after the first unsaved one, for steady typing).

---

## src/features/project/repository.ts

[Source](../src/features/project/repository.ts)

On-disk project format (v2):

  MyNovel/
    project.json          title, author, chapter order + metadata, canvas layout
    codex.json            characters, items, locations, factions, lore
    relationships.json
    chapters/<id>.json    one TipTap document per chapter
    snapshots/<id>.json   saved versions of that chapter (Snapshot[])
    images/<id>.webp      card images, and the cover and pictures in the text as a .jpg or .png (ids come from their content)
    chat.json             the companion conversation, only when the writer
                          chose to keep it (features/memory/keptChat.ts)
    encryption.json       only in an encrypted project (features/encryption):
                          then every other file is sealed (lib/crypto/sealing.ts)

One file per chapter keeps saves small and diffs readable.

A series (domain/series.ts) keeps the shared world at its top and each
book in a folder of its own:

  My Series/
    series.json           the books in order, the last one open, and the world's
                          kinds, research, dictionary and house style
    codex.json            every entry, shared by all the books
    relationships.json    links between entries
    images/               entry faces and research pictures
    books/<book id>/      a book folder as above, minus codex.json; its
                          project.json says it's in a series, its
                          relationships.json holds links to its chapters and
                          notes, its images/ chapter strips, maps and cover

An encrypted series keeps its encryption.json at the top: one password for
the world and every book.

### `ProjectRepository` <sub>interface</sub>

```ts
interface ProjectRepository { …
```

Where projects are read from and written to. Swappable so the browser
preview (localStorage) and the desktop app (real folders) share all other code.

### `FolderSummary` <sub>interface</sub>

```ts
interface FolderSummary {
  /** The folder to open: the project's own, or a series' top folder. */
  location: string
  kind: 'project' | 'series'
  encrypted: boolean
  /** Null when encrypted. */
  title: string | null
  /** Words and chapters (of every book, for a series); null when encrypted. */
  words: number | null
  chapters: number | null
  /** A series' books. */
  books?: number
}
```

A project or series folder, read without opening it (for the project
library). An encrypted one says only that: its title and counts are sealed.

### `folderName` <sub>function</sub>

```ts
const folderName = (dir: string) => …
```

The folder's own name: the last part of its path.

### `seriesDirOf` <sub>function</sub>

```ts
function seriesDirOf(bookDir: string): string
```

The series folder of a book folder inside it (two folders up: My Series/books/<id>).

### `safeFolderName` <sub>function</sub>

```ts
function safeFolderName(title: string): string
```

Turn a title into a folder name that's valid on Windows, macOS and Linux.

### `saveImages` <sub>function</sub>

```ts
async function saveImages(fs: ProjectFs, dir: string, images: Record<string, string>)
```

The images cards use, written to images/ (new ones only), and files no card uses removed.

### `readImages` <sub>function</sub>

```ts
async function readImages(fs: Fs, dir: string): Promise<Record<string, string>>
```

Every picture in a folder's images/, by id (its file name without the extension).

### `describeFolderWith` <sub>function</sub>

```ts
async function describeFolderWith(fs: Pick<ProjectFs, 'exists' | 'readTextFile'>, dir: string): Promise<FolderSummary | null>
```

Read what a folder holds without opening it (plain reads: an encrypted
folder is only reported as encrypted). Books of a series are skipped: they
open from the series' folder.

### `projectRepository` <sub>const</sub>

```ts
const projectRepository: ProjectRepository = isTauri ? tauriRepository : browserRepository
```

The repository for the current platform: real folders in Tauri, localStorage in the browser.

---

## src/features/project/restoreStore.ts

[Source](../src/features/project/restoreStore.ts)

### `useRestoreStore` <sub>const</sub>

```ts
const useRestoreStore
```

Whether the restore dialog is open (File → Restore a backup…).

---

## src/features/project/sampleProject.ts

[Source](../src/features/project/sampleProject.ts)

### `createSampleProject` <sub>function</sub>

```ts
function createSampleProject(): Project
```

The sample story, shown until the writer opens a project of their own: a
short book in progress. Seven chapters are written, the last of them roughly,
and one is only planned, so
every view has something real in it: parts, scenes, a flashback, two points
of view, plot threads, ideas, links and details that change. (No story
structure: its advice on where beats fall would be about an unfinished book.)
Nothing about the writer is made up: no words per day, no streak. Ten
mistakes are hidden in it on purpose (features/sampleHunt/planted.ts).

---

## src/features/project/sampleProse.ts

[Source](../src/features/project/sampleProse.ts)

### `SAMPLE_PROSE` <sub>const</sub>

```ts
const SAMPLE_PROSE
```

The sample story's text, by chapter. A blank line starts a paragraph and
`***` alone is a scene break. Only words live here; the plan around them
(who, when, plot threads) is in sampleProject.ts.

Ten mistakes are hidden in it on purpose, for a writer to try their model
on: features/sampleHunt/planted.ts lists them. Don't correct them.

---

## src/features/project/templates.ts

[Source](../src/features/project/templates.ts)

### `TemplateId` <sub>type</sub>

```ts
type TemplateId = 'blank' | 'sample'
```

Starting points offered by the New project dialog.

### `TEMPLATES` <sub>const</sub>

```ts
const TEMPLATES: { id: TemplateId; label: string; description: string }[]
```

Template choices with labels for the New project dialog.

### `createProjectFromTemplate` <sub>function</sub>

```ts
function createProjectFromTemplate(template: TemplateId, title: string, author: string): Project
```

Build a new in-memory project. Always gets a fresh id, so the workspace resets.

- `template`: `blank` (one empty chapter) or `sample` (The Ember Lantern).
- `title`: Project title; also used for the folder name.
- `author`: May be empty.

---

## src/features/project/workspaceStore.ts

[Source](../src/features/project/workspaceStore.ts)

### `WorkspaceView` <sub>type</sub>

```ts
type WorkspaceView = 'canvas' | 'ideas' | 'outline' | 'timeline' | 'grid' | 'write' | 'layout' | 'read'
```

UI-only state: what the writer is looking at. Never saved into the project.

### `useWorkspaceStore` <sub>const</sub>

```ts
const useWorkspaceStore
```

What the writer is looking at (view, open chapter, inspector, overlays).
Resets itself when a different project is opened; see the subscriptions below.

---

## src/features/proofread/ProofreadPanel.tsx

[Source](../src/features/proofread/ProofreadPanel.tsx)

### `ProofreadPanel` <sub>component</sub>

```ts
function ProofreadPanel()
```

Proofreading results in the Lunaris panel: progress while a run is going,
then every underlined issue with Accept / Dismiss, plus anything Lunaris
reported that couldn't be placed in the text.

---

## src/features/proofread/menuContributions.ts

[Source](../src/features/proofread/menuContributions.ts)

Proofreading in the manuscript's right-click menu: Accept / Dismiss when the
pointer is on an underlined issue (top), and the Proofread commands next to
the other Lunaris actions (bottom). Imported once by the app shell.

---

## src/features/proofread/proofread.ts

[Source](../src/features/proofread/proofread.ts)

Proofreading by Lunaris: the pure parts. Splitting paragraphs into requests,
the prompt, reading the model's JSON, and finding each quoted passage in its
paragraph. No editor or network code here, so all of it is unit-tested.

The model never returns positions. It returns `{ p, quote, replacement,
message }`, and we find `quote` inside paragraph `p` ourselves. Anything we
can't find exactly is reported as "couldn't place" rather than guessed.

### `ProofKind` <sub>type</sub>

```ts
type ProofKind = 'spelling' | 'grammar' | 'punctuation' | 'style'
```

What kind of problem an issue is. Drives its underline color.

### `RawIssue` <sub>interface</sub>

```ts
interface RawIssue {
  /** 1-based paragraph number within the request. */
  p: number
  /** Exact words from the paragraph. */
  quote: string
  /** Corrected text for `quote`, or null when it's advice only. */
  replacement: string | null
  message: string
  kind: ProofKind
}
```

One issue as the model reported it (validated).

### `ProofParagraph` <sub>interface</sub>

```ts
interface ProofParagraph {
  /** Text with leaf nodes (hard breaks) as U+FFFC, so offsets match document positions. */
  text: string
}
```

A paragraph sent for proofreading.

### `MAX_BATCH_CHARS` <sub>const</sub>

```ts
const MAX_BATCH_CHARS = 2400
```

Most characters of prose per request. Small local models do better with short inputs.

### `batchParagraphs` <sub>function</sub>

```ts
function batchParagraphs(paragraphs: ProofParagraph[], maxChars = MAX_BATCH_CHARS): number[][]
```

Group paragraphs into requests of at most `maxChars` characters each. A
paragraph longer than that gets a request of its own (never split mid-sentence).
- **Returns:** indexes into `paragraphs`, per batch.

### `proofreadMessages` <sub>function</sub>

```ts
function proofreadMessages(paragraphs: string[], knownWords: string[], houseStyle: string[] = []): ChatMessage[]
```

The chat messages for one batch.
- `paragraphs`: The batch, numbered from 1 in the prompt.
- `knownWords`: Names and invented words that are correct as written.
- `houseStyle`: The book's house style as rules (`styleRules`), if it has one.

### `extractJson` <sub>function</sub>

```ts
function extractJson(reply: string): unknown
```

Pull the JSON out of a reply that may have reasoning, code fences or chatter
around it (proofreading, read-through notes).
@throws when there's no JSON in it.

### `parseIssues` <sub>function</sub>

```ts
function parseIssues(reply: string, paragraphCount: number): RawIssue[]
```

Read the model's reply into issues, dropping malformed or no-op items.
Accepts a bare array or `{ "issues": [...] }`.
@throws if no JSON can be found at all.

### `locateQuote` <sub>function</sub>

```ts
function locateQuote(text: string, quote: string, taken: { from: number; to: number }[] = []): { from: number; to: number } | null
```

Find `quote` in a paragraph. Tries an exact match, then one that ignores
curly vs straight quotes, then one that also ignores case. Skips ranges
already used by other issues, so two issues quoting the same word land on
different occurrences.
- **Returns:** character offsets in `text`, or null if it isn't there.

---

## src/features/proofread/proofreadExtension.ts

[Source](../src/features/proofread/proofreadExtension.ts)

TipTap extension holding Lunaris's proofreading issues as underlines.

Issues are inline decorations, mapped through every edit so they follow the
text. The same marks carry edits the companion proposed in the chat
(`source: 'chat'`, see features/ai/edits.ts), drawn as the change itself:
words to go struck out, new ones in place, and buttons to accept it or not.
An issue disappears by itself as soon as its text no longer reads
exactly as quoted (the writer fixed it some other way). Hovering one shows
the explanation in the themed tooltip (`data-tip`).

### `ProofIssue` <sub>interface</sub>

```ts
interface ProofIssue {
  id: string
  from: number
  to: number
  /** The text the issue covers, as it was when placed. */
  quote: string
  replacement: string | null
  message: string
  kind: ProofKind
  /** Where it came from: a proofreading run (the default) or an edit proposed in the chat. */
  source?: 'proofread' | 'chat'
  /** New prose to go in at `from` (which is `to`), between two paragraphs. */
  add?: true
}
```

An issue placed in the document.

### `proofreadKey` <sub>const</sub>

```ts
const proofreadKey = new PluginKey<DecorationSet>('proofread')
```

Plugin key, for reading issues from outside the editor.

### `onDecided` <sub>const</sub>

```ts
const onDecided = new Set<(id: string, outcome: 'accepted' | 'dismissed') => void>()
```

Told when the writer decides on a change with its buttons in the text.

### `proofIssues` <sub>function</sub>

```ts
function proofIssues(state: EditorState): ProofIssue[]
```

All issues in the editor, in document order.

### `proofIssueAt` <sub>function</sub>

```ts
function proofIssueAt(state: EditorState, pos: number): ProofIssue | null
```

The issue under document position `pos`, if any.

### `Proofread` <sub>const</sub>

```ts
const Proofread
```

The extension. Add it to the editor's `extensions`.

---

## src/features/proofread/proofreadStore.ts

[Source](../src/features/proofread/proofreadStore.ts)

### `ProofScope` <sub>type</sub>

```ts
type ProofScope = 'chapter' | 'selection'
```

What to proofread.

### `UnplacedIssue` <sub>type</sub>

```ts
type UnplacedIssue = Pick<RawIssue, 'quote' | 'replacement' | 'message'>
```

An issue the model reported whose quote couldn't be found in the text.

### `useProofreadStore` <sub>const</sub>

```ts
const useProofreadStore
```

Lunaris proofreading runs. Sends paragraphs in batches, then underlines each
reported issue where its quote is found. Issues live in the editor (see
proofreadExtension); this store holds progress and the run's summary.

---

## src/features/readAloud/ReadAloudBar.tsx

[Source](../src/features/readAloud/ReadAloudBar.tsx)

### `ReadAloudBar` <sub>component</sub>

```ts
function ReadAloudBar()
```

The controls at the foot of the page while the chapter is read aloud; nothing the rest of the time.

---

## src/features/readAloud/menuContributions.ts

[Source](../src/features/readAloud/menuContributions.ts)

Reading aloud in the manuscript's right-click menu: the selection, or from
the sentence clicked. Imported once by the app shell.

---

## src/features/readAloud/readAloudExtension.ts

[Source](../src/features/readAloud/readAloudExtension.ts)

TipTap extension: where reading aloud has got to. The sentence being read
has a soft highlight and the word being said a stronger one. The places are
kept here because they follow edits: type above the voice, and it still
carries on from the right spot.

### `ReadingPlace` <sub>interface</sub>

```ts
interface ReadingPlace {
  sentence: Span
  word: Span | null
  /** Where to stop (a selection's end), or null for the end of the chapter. */
  until: number | null
}
```

Where reading has got to.

### `readingPlace` <sub>function</sub>

```ts
const readingPlace = (state: EditorState): ReadingPlace | null => …
```

Where reading has got to in this editor, or null when nothing's being read.

### `setReadingPlace` <sub>function</sub>

```ts
function setReadingPlace(editor: Editor, place: ReadingPlace | null): void
```

Move the marks (null clears them). Not an edit: nothing to undo or save.

### `ReadAloud` <sub>const</sub>

```ts
const ReadAloud
```

The marks for reading aloud (see the file comment).

---

## src/features/readAloud/readAloudStore.ts

[Source](../src/features/readAloud/readAloudStore.ts)

Reading the chapter aloud with a voice on this computer: from a selection,
the caret or a spot in the page, a sentence at a time (sentences.ts).
Pausing stops the voice and remembers the word, so it carries on from there
even with another voice or speed.

### `useReadAloudStore` <sub>const</sub>

```ts
const useReadAloudStore
```

Reading aloud: what it's doing, and its controls.

---

## src/features/readAloud/sentences.ts

[Source](../src/features/readAloud/sentences.ts)

Reading aloud goes a sentence at a time, and each sentence is found only
when it's about to be read, in the document as it is by then. So what's
typed ahead of the voice is read, and what's deleted isn't.

### `Span` <sub>interface</sub>

```ts
interface Span {
  from: number
  to: number
}
```

A stretch of the document.

### `Sentence` <sub>interface</sub>

```ts
interface Sentence extends Span {
  text: string
}
```

A sentence to read: where it is, and its text, one character per document position.

### `splitSentences` <sub>function</sub>

```ts
function splitSentences(text: string): Span[]
```

Split a paragraph into sentences, as offsets into it.

### `nextSentence` <sub>function</sub>

```ts
function nextSentence(doc: PMNode, from: number, until = doc.content.size): Sentence | null
```

The next thing to read from a position: the sentence there (its rest, if
the position is inside one) or the next one with anything to say.
- `until`: Where reading stops; the end of the document if left out.
- **Returns:** null when there's nothing left.

### `sentenceStart` <sub>function</sub>

```ts
function sentenceStart(doc: PMNode, pos: number): number
```

Where the sentence at a position begins, for reading from the caret.

### `previousSentence` <sub>function</sub>

```ts
function previousSentence(doc: PMNode, pos: number): Sentence | null
```

The last sentence before a position, or null at the top.

### `wordAt` <sub>function</sub>

```ts
function wordAt(text: string, index: number): Span
```

The word at a character of the text (voices say where they've got to, not always how long the word is).

---

## src/features/readAloud/voices.ts

[Source](../src/features/readAloud/voices.ts)

The voices reading aloud can use: only the ones on this computer. A webview
may also offer online voices, which send the text away to be spoken; those
are never listed or used.

### `Voice` <sub>type</sub>

```ts
type Voice = Pick<SpeechSynthesisVoice, 'voiceURI' | 'name' | 'lang' | 'localService' | 'default'>
```

What's needed of a voice to list it and choose one.

### `localVoices` <sub>function</sub>

```ts
async function localVoices(): Promise<SpeechSynthesisVoice[]>
```

The voices on this computer (none if the webview can't speak).

### `bookLanguage` <sub>function</sub>

```ts
function bookLanguage(style: HouseStyle | undefined): string
```

The language a book is written in, as a voice would call it ("en-GB", "de-DE").

### `pickVoice` <sub>function</sub>

```ts
function pickVoice<V extends Voice>(voices: V[], chosen: string, language: string): V | undefined
```

The voice to read a book with: the writer's choice if it speaks the book's
language, else one that does (its own region first), else their choice or
the system's default anyway.

### `voiceLabel` <sub>function</sub>

```ts
function voiceLabel(voice: Voice, list: Voice[]): string
```

A voice's name as the picker shows it: "Microsoft Zira - English (United
States)" is "Zira", with its language ("Zira (en-US)") when the list has
more than one.

---

## src/features/readThrough/ReadThroughPanel.tsx

[Source](../src/features/readThrough/ReadThroughPanel.tsx)

### `ReadThroughPanel` <sub>component</sub>

```ts
function ReadThroughPanel()
```

A read-through's progress and outcome, in the companion's panel: reading
part n of m (Stop), then how many notes she left in the margin, with a way
to remove them all. Shown for the chapter that was read.

---

## src/features/readThrough/readThrough.ts

[Source](../src/features/readThrough/readThrough.ts)

Read-through notes: the companion reads a chapter like a first reader and
leaves notes in the margin, as comments on the passages they're about (see
features/comments). The pure parts: the prompt and reading the reply.

As with proofreading, the model never returns positions: each note quotes
a few words from a numbered paragraph, and we find them ourselves
(`locateQuote`). A note whose words can't be found isn't placed anywhere.

### `RawNote` <sub>interface</sub>

```ts
interface RawNote {
  /** 1-based paragraph number within the request. */
  p: number
  /** A few exact words from that paragraph. */
  quote: string
  note: string
}
```

One note as the model wrote it (validated).

### `READ_BATCH_CHARS` <sub>const</sub>

```ts
const READ_BATCH_CHARS = 6000
```

Most characters of prose per request: enough of the chapter to read it as a whole.

### `NOTES_PER_BATCH` <sub>const</sub>

```ts
const NOTES_PER_BATCH = 3
```

Most notes asked for per request, so the margin stays readable.

### `ReadContext` <sub>interface</sub>

```ts
interface ReadContext {
  /** The companion's own system prompt opening (`companionPrompt`). */
  persona: string
  title: string
  synopsis: string
  /** Whose eyes the chapter is seen through (`povContext`). */
  pov?: string
  /** Who and what appears in the chapter, with a line about each. */
  cast: { name: string; summary: string }[]
  /** What the writer asked her to look for, if anything. */
  focus?: string
  /** Which part this is (1-based) and how many there are. */
  part: number
  parts: number
}
```

What the companion knows about the chapter she's reading.

### `readThroughMessages` <sub>function</sub>

```ts
function readThroughMessages(ctx: ReadContext, paragraphs: string[]): ChatMessage[]
```

The chat messages for one part of the chapter, its paragraphs numbered from 1.

### `parseNotes` <sub>function</sub>

```ts
function parseNotes(reply: string, paragraphCount: number): RawNote[]
```

Read the reply into notes, dropping malformed ones and any past the limit.
Accepts a bare array or `{ "notes": [...] }`.
@throws if no JSON can be found at all.

---

## src/features/readThrough/readThroughStore.ts

[Source](../src/features/readThrough/readThroughStore.ts)

### `useReadThroughStore` <sub>const</sub>

```ts
const useReadThroughStore
```

Read-through notes: the companion reads a chapter in parts and leaves notes
as comments in its margin, written as her (see readThrough.ts). This store
holds the run's progress and summary; the notes live in the chapter.

---

## src/features/reading/ReadingView.tsx

[Source](../src/features/reading/ReadingView.tsx)

### `ReadingView` <sub>component</sub>

```ts
function ReadingView()
```

Reading mode: the whole manuscript as one read-only page, chapter after
chapter, with the comments beside it. Select a passage to comment on it or
to open it in the writing view and fix it there.

---

## src/features/reading/reading.ts

[Source](../src/features/reading/reading.ts)

Reading mode's arithmetic: how long the book takes to read, and how many
comments a chapter holds (read from its saved document, without an editor).

### `READING_WPM` <sub>const</sub>

```ts
const READING_WPM = 250
```

Words a minute for "about n min to read": a common silent-reading pace.

### `readingTime` <sub>function</sub>

```ts
function readingTime(words: number, wpm = READING_WPM): string
```

"under a minute", "about 12 min" or "about 3 h 5 min" to read this many words.

### `countComments` <sub>function</sub>

```ts
function countComments(doc: JSONContent | undefined): { open: number; resolved: number }
```

Comments in a saved chapter document: open ones and resolved ones, each counted once.

---

## src/features/reading/readingActions.ts

[Source](../src/features/reading/readingActions.ts)

What can be done with a passage selected in reading mode: comment on it,
or open it in the writing view to fix it. Each chapter's read-only editor
registers itself here while it's on the page.

Comments live in the chapter's document, so, as in the writing view, the
chapter's own editor undoes them (the project's undo never touches chapter
content). Reading mode keeps the order of changes across chapters, so
Ctrl+Z undoes the latest one, whichever chapter it was in.

### `HISTORY_META` <sub>const</sub>

```ts
const HISTORY_META = 'history$'
```

The meta prosemirror-history puts on its own undo and redo transactions.

### `noteReadingChange` <sub>function</sub>

```ts
function noteReadingChange(chapterId: Id): void
```

A comment changed in this chapter (not by undo or redo).

### `forgetReadingChanges` <sub>function</sub>

```ts
function forgetReadingChanges(): void
```

Reading mode closed: its editors and their undo go with it.

### `canStepReading` <sub>function</sub>

```ts
function canStepReading(direction: 'undo' | 'redo'): boolean
```

Whether there's a comment change to undo (`'undo'`) or redo (`'redo'`) while reading.

### `stepReading` <sub>function</sub>

```ts
function stepReading(direction: 'undo' | 'redo'): boolean
```

Undo or redo the latest comment change made while reading.
- **Returns:** false when there's none.

### `registerReadingEditor` <sub>function</sub>

```ts
function registerReadingEditor(chapterId: Id, editor: Editor | null): void
```

Note a chapter's reading editor (or, with null, that it's gone).

### `readingEditor` <sub>function</sub>

```ts
const readingEditor = (chapterId: Id): Editor | undefined => …
```

A chapter's reading editor, while reading mode shows it.

### `commentOnReadingSelection` <sub>function</sub>

```ts
function commentOnReadingSelection(): boolean
```

Comment on the selected passage and open its card for the note.
- **Returns:** false when nothing is selected.

### `editReadingSelection` <sub>function</sub>

```ts
function editReadingSelection(): boolean
```

Open the selected passage in the writing view, selected there.
- **Returns:** false when nothing is selected.

---

## src/features/reading/readingStore.ts

[Source](../src/features/reading/readingStore.ts)

### `useReadingStore` <sub>const</sub>

```ts
const useReadingStore
```

Reading mode's state for this session. Never saved into the project.

---

## src/features/rehearsal/RehearsalTurns.tsx

[Source](../src/features/rehearsal/RehearsalTurns.tsx)

### `RehearsalBar` <sub>component</sub>

```ts
function RehearsalBar()
```

While a rehearsal is on, in place of what the companion sees: who's in it, where in the story, and the way out.

### `CharacterTurn` <sub>component</sub>

```ts
function CharacterTurn({ turn, speaker, firstOfRun, streaming, latest, canInsert }: { turn: ConversationTurn; speaker: NonNullable<ConversationTurn['speaker']>; firstOfRun: boolean; streaming: boolean; latest: boolean; canInsert: boolean })
```

What a character said: their own face and color, never the companion's.

### `GoOn` <sub>component</sub>

```ts
function GoOn({ begin }: { begin?: boolean })
```

Let two in a scene go on without a direction.

---

## src/features/rehearsal/rehearsal.ts

[Source](../src/features/rehearsal/rehearsal.ts)

Character rehearsals, the pure parts: who's in one, what each character is
told (their card as it stands at that point, what they were there for, and
their own lines from the book), and reading what the companion proposes
afterwards. Each character is asked for on their own, so in a scene of two
neither knows what's only on the other's card.

### `Rehearsal` <sub>interface</sub>

```ts
interface Rehearsal {
  id: string
  /** Who's in it: codex entries. */
  cast: Id[]
  /** Where in the story they are: their cards and lines up to this chapter. */
  chapterId?: Id
  /** Who the writer speaks as, when talking with one character as another. */
  as?: Id
}
```

A rehearsal: one character to talk with, or two in a scene.

### `Said` <sub>interface</sub>

```ts
interface Said {
  speaker?: Id
  text: string
}
```

Something said in a rehearsal: by a character, or by the writer (no speaker).

### `voiceBudget` <sub>function</sub>

```ts
const voiceBudget = (window: number) => …
```

Characters of their own lines, and of the story so far, for a model's window (in tokens).

### `characterNotes` <sub>function</sub>

```ts
function characterNotes(project: Project, id: Id, chapterId: Id | undefined, window: number): string
```

What a character has to go on: their card, who they're tied to, the chapters they were in, and how they talk.

### `characterMessages` <sub>function</sub>

```ts
function characterMessages(project: Project, { cast, chapterId, as }: Rehearsal, id: Id, said: Said[], window: number): ChatMessage[]
```

What one character is asked, for their next words.

### `speakingOrder` <sub>function</sub>

```ts
function speakingOrder(project: Project, { cast }: Rehearsal, said: Said[], direction = ''): Id[]
```

Who speaks, in order, after a direction (or none): whoever it names first, else whoever didn't speak last.

### `cleanSaid` <sub>function</sub>

```ts
function cleanSaid(reply: string, name: string, others: string[] = []): string
```

A model's reply as one character's words: no thinking, no name in front, nobody else's lines.

### `reviewMessages` <sub>function</sub>

```ts
function reviewMessages(project: Project, rehearsal: Rehearsal, said: Said[], persona: string, window: number): ChatMessage[]
```

What the companion is asked once it's over: what it showed, and changes worth making to the card and the lines.

### `readReview` <sub>function</sub>

```ts
function readReview(project: Project, { cast, chapterId }: Rehearsal, reply: string): { text: string; actions: ChatAction[]; edits: ProposedEdit[] }
```

What the companion proposed, kept to what a rehearsal may change: details
on the cards of those in it, and words inside their own lines.

---

## src/features/rehearsal/rehearse.ts

[Source](../src/features/rehearsal/rehearse.ts)

Running a rehearsal in the chat. While one is on, messages go to the
character (or direct the two in a scene), not to the companion, and what's
said stays out of the companion's own conversation. Nothing in the book
changes: afterwards the companion can go over it and propose changes, on
the usual cards.

### `GO_OVER` <sub>const</sub>

```ts
const GO_OVER = 'Go over the rehearsal'
```

What to say to have the companion look back over a rehearsal.

### `activeRehearsal` <sub>function</sub>

```ts
function activeRehearsal(): Rehearsal | undefined
```

The rehearsal that's on, or undefined.

### `useRehearsal` <sub>function</sub>

```ts
function useRehearsal(): Rehearsal | undefined
```

The rehearsal that's on, or undefined, for components.

### `castNames` <sub>function</sub>

```ts
function castNames(project: Project, cast: Id[]): string
```

"Mira", or "Mira and Captain Voss".

### `startRehearsal` <sub>function</sub>

```ts
function startRehearsal(rehearsal: Omit<Rehearsal, 'id'>, setup?: string)
```

Start a rehearsal, ending one that's on. With a scene set for two, they begin it.

### `sayInRehearsal` <sub>function</sub>

```ts
function sayInRehearsal(message = '')
```

Say something in the rehearsal that's on: to the character, or as a direction to two (nothing: they go on by themselves).

### `endRehearsal` <sub>function</sub>

```ts
function endRehearsal()
```

End the rehearsal; the companion offers to go over it if there was one to speak of.

### `goOverRehearsal` <sub>function</sub>

```ts
function goOverRehearsal(): boolean
```

The companion looks back over the latest rehearsal and proposes changes to
the cards and lines of those in it, each to accept or not.
- **Returns:** false when there's none to go over.

---

## src/features/rehearsal/voice.ts

[Source](../src/features/rehearsal/voice.ts)

A character's own lines from the book: what a rehearsal voices them from.

### `linesOf` <sub>function</sub>

```ts
function linesOf(project: Project, id: Id, chapterId?: Id): (DialogueLine & { sure: boolean })[]
```

What a character says up to a chapter (all of it without one), in book order. Lines only guessed to be theirs are left out.

---

## src/features/rename/RenameDialog.tsx

[Source](../src/features/rename/RenameDialog.tsx)

### `RenameDialog` <sub>component</sub>

```ts
function RenameDialog()
```

"Rename everywhere": a codex entry's new name, followed through the story and the codex.

---

## src/features/rename/applyRename.ts

[Source](../src/features/rename/applyRename.ts)

### `RenameSummary` <sub>interface</sub>

```ts
interface RenameSummary {
  chapters: number
  replaced: number
}
```

What a rename changed.

### `applyRename` <sub>function</sub>

```ts
async function applyRename(choice: RenameChoice, chapters: readonly Id[]): Promise<RenameSummary>
```

Rename an entry everywhere chosen: the chosen chapters' prose first (each
snapshotted beforehand, "Before renaming …", so it can be brought back per
chapter; the open chapter goes through the editor, so Ctrl+Z works there
too), then the codex as one undoable change.

---

## src/features/rename/renameEverywhere.ts

[Source](../src/features/rename/renameEverywhere.ts)

Renaming a codex entry everywhere: the entry, the prose that names it and
the other entries that mention it, previewed chapter by chapter before
anything changes.

Matching is the editor's find with whole words and exact case: "Will" the
character, not "will" the verb; "Mira's" counts (the apostrophe ends the
word), "Miranda" doesn't. Only the entry's name is followed; its other
names (aliases) stay as they are.

### `renameOptions` <sub>function</sub>

```ts
function renameOptions(oldName: string): FindOptions
```

How the old name is looked for: whole words, exact case.

### `RenameChapter` <sub>interface</sub>

```ts
interface RenameChapter {
  chapterId: Id
  title: string
  hits: ChapterHit[]
}
```

One chapter that names the entry.

### `RenameEntry` <sub>interface</sub>

```ts
interface RenameEntry {
  entryId: Id
  name: string
  hits: CodexHit[]
}
```

Another codex entry (or the entry's own text) that mentions the name.

### `RenamePreview` <sub>interface</sub>

```ts
interface RenamePreview {
  /** The name being replaced (the entry's name now, trimmed). */
  oldName: string
  chapters: RenameChapter[]
  /** Entries whose text mentions the name, the renamed one's own summary and fields included (not its name). */
  entries: RenameEntry[]
}
```

Everywhere a rename would reach.

### `previewRename` <sub>function</sub>

```ts
function previewRename(project: Project, entryId: Id): RenamePreview | null
```

Where renaming `entryId` would change the prose and the codex.
- **Returns:** null when there's no such entry or it has no name yet.

### `leftOutAtFirst` <sub>function</sub>

```ts
function leftOutAtFirst(preview: RenamePreview, entryId: Id): Id[]
```

What starts left out of a rename: other entries whose own name holds the
old one ("Mira's Rest" when renaming Mira), since renaming them too is
seldom meant. The writer can tick them back in.

### `renameInEntry` <sub>function</sub>

```ts
function renameInEntry(entry: CodexEntry, oldName: string, newName: string): CodexEntry
```

An entry with `oldName` replaced by `newName` in its text: name, other
names, summary and fields, what fields change to later (field names are
left alone).

### `RenameChoice` <sub>interface</sub>

```ts
interface RenameChoice {
  entryId: Id
  newName: string
  /** Entries whose text should follow (the renamed entry's own summary and fields included). */
  entries: Id[]
  /** Keep the old name among the entry's other names, so older mentions still count as it. */
  keepOldName: boolean
}
```

What to change, as chosen in the preview.

### `renameCodex` <sub>function</sub>

```ts
function renameCodex(project: Project, choice: RenameChoice): Project['codex']
```

The codex after a rename: the entry's new name (plus the old one as
another name, if asked), and the name replaced in the chosen entries'
text. Chapters are changed separately (through snapshots and the editor).

### `renameNotes` <sub>function</sub>

```ts
function renameNotes(project: Project, choice: RenameChoice): Relationship[]
```

The links after a rename, with the name replaced in the notes on pairs that the preview showed under a chosen entry.

### `renameProblem` <sub>function</sub>

```ts
function renameProblem(oldName: string, newName: string): string | null
```

Why a new name can't be used yet, or null when it can. Another entry with
the same name is allowed (two people can share one) but worth a warning,
which `nameTaken` gives.

### `nameTaken` <sub>function</sub>

```ts
function nameTaken(project: Project, entryId: Id, newName: string): CodexEntry | undefined
```

Another entry already called `newName` (exact case), if any.

---

## src/features/rename/renameStore.ts

[Source](../src/features/rename/renameStore.ts)

### `useRenameStore` <sub>const</sub>

```ts
const useRenameStore
```

Whether "Rename everywhere" is open, and for which entry.

---

## src/features/research/AttachedResearch.tsx

[Source](../src/features/research/AttachedResearch.tsx)

### `AttachedResearch` <sub>component</sub>

```ts
function AttachedResearch({ targetId, name }: { targetId: Id; name: string })
```

The research attached to an entry, in its dossier: quotes, pictures and
links at a glance, newest first, and a way to the shelf filtered to it.
Folds away with the card's other parts, and shows nothing when there's none
(attaching is done on the shelf).

---

## src/features/research/ResearchShelf.tsx

[Source](../src/features/research/ResearchShelf.tsx)

### `ResearchShelf` <sub>component</sub>

```ts
function ResearchShelf()
```

The research shelf, shown in place of the chapters: quotes, pictures and
links kept for the book, each attached to the entries and chapters it's
for. Pictures can be dropped or pasted onto it. Kept beside the codex, not
in it, and never sent to the companion.

---

## src/features/research/researchActions.ts

[Source](../src/features/research/researchActions.ts)

Putting things on the research shelf and taking them off: each one undo
step. Images are made no larger than `RESEARCH_IMAGE_MAX_SIDE` and stored
with the project's other images; one no item shows any more is dropped.

### `RESEARCH_IMAGE_MAX_SIDE` <sub>const</sub>

```ts
const RESEARCH_IMAGE_MAX_SIDE = 1600
```

Longest side a research picture is kept at (pixels): enough to study, small enough to save quickly.

### `addResearchItem` <sub>function</sub>

```ts
function addResearchItem(draft: ResearchDraft): Id
```

Put a new item on the shelf. @returns Its id.

### `addResearchLink` <sub>function</sub>

```ts
function addResearchLink(address: string, title: string, attachedTo: Id[] = []): Id | null
```

Put a link on the shelf, if the address is a web address.
- **Returns:** Its id, or null when the address isn't one (nothing is added).

### `chooseResearchImage` <sub>function</sub>

```ts
async function chooseResearchImage(attachedTo: Id[] = []): Promise<Id | null>
```

Ask for an image file and put it on the shelf. @returns Its item's id, or null if none was added.

### `researchImageFromFile` <sub>function</sub>

```ts
async function researchImageFromFile(file: File, attachedTo: Id[] = []): Promise<Id | null>
```

Put an image file (dropped or pasted) on the shelf. Says so if it isn't an image.

### `editResearch` <sub>function</sub>

```ts
function editResearch(id: Id, patch: Partial<Pick<ResearchItem, 'text' | 'source' | 'url'>>): void
```

Change an item's words (quote, title or caption), source or address. Typing in one item merges into one undo step.

### `deleteResearch` <sub>function</sub>

```ts
function deleteResearch(id: Id): void
```

Take an item off the shelf (and its picture, unless something else shows it).

### `attachResearchTo` <sub>function</sub>

```ts
function attachResearchTo(id: Id, targetId: Id): void
```

Attach an item to an entry or chapter.

### `detachResearchFrom` <sub>function</sub>

```ts
function detachResearchFrom(id: Id, targetId: Id): void
```

Detach an item from an entry or chapter (it stays on the shelf).

### `openResearchLink` <sub>function</sub>

```ts
async function openResearchLink(url: string): Promise<void>
```

Open a link in the writer's browser. Says so if it can't.

---

## src/features/research/researchStore.ts

[Source](../src/features/research/researchStore.ts)

### `useResearchStore` <sub>const</sub>

```ts
const useResearchStore
```

Research shelf state: open or closed, what it shows, what's being added.

---

## src/features/research/targets.ts

[Source](../src/features/research/targets.ts)

What research can be attached to: the book's chapters (in order) and codex
entries (by name), named the way the shelf shows them.

### `ResearchTarget` <sub>interface</sub>

```ts
interface ResearchTarget {
  value: Id
  label: string
}
```

Something research can be attached to, as a menu shows it.

### `targetName` <sub>function</sub>

```ts
function targetName(project: Pick<Project, 'id' | 'chapters' | 'chapterOrder' | 'codex' | 'series'>, id: Id): string | null
```

An entry's or chapter's name on a chip ("Mira", "Ch 3: The Wake"; in a
series, "Book One, Ch 3: The Wake" for another book's), or null when it's gone.

### `researchTargets` <sub>function</sub>

```ts
function researchTargets(project: Pick<Project, 'chapters' | 'chapterOrder' | 'codex' | 'kinds'>): ResearchTarget[]
```

Every chapter (in story order), then every entry (by name, with its kind): what research can be attached to.

---

## src/features/revision/RevisionDialogs.tsx

[Source](../src/features/revision/RevisionDialogs.tsx)

### `RevisionDialogs` <sub>component</sub>

```ts
function RevisionDialogs()
```

The revision dialogs (mounted once in the app): the passes, or one chapter's checklist.

### `PassesButton` <sub>component</sub>

```ts
function PassesButton({ chapterId }: { chapterId: Id })
```

The open chapter's progress through the passes, in its header: "Passes 1/4"
(passes done of all). Shows nothing until there are passes.

---

## src/features/revision/passes.ts

[Source](../src/features/revision/passes.ts)

Revision passes: the writer's own rounds of revision (structure, characters,
a line edit…), each with a checklist worked through chapter by chapter.
The pure parts: changing passes and their items, ticking them off per
chapter, and reading progress.

### `STARTER_PASSES` <sub>const</sub>

```ts
const STARTER_PASSES: readonly { name: string; items: readonly string[] }[]
```

A common set of passes to start from, editable once added.

### `newPass` <sub>function</sub>

```ts
function newPass(name: string, items: readonly string[] = []): RevisionPass
```

A new pass with fresh ids, from a name and checklist lines (blank ones dropped).

### `passList` <sub>function</sub>

```ts
const passList = (project: Pick<Project, 'passes'>): RevisionPass[] => …
```

The project's passes, in order.

### `addPasses` <sub>function</sub>

```ts
function addPasses(project: Project, passes: RevisionPass[]): Project
```

Add passes at the end.

### `renamePass` <sub>function</sub>

```ts
const renamePass = (project: Project, id: Id, name: string): Project => …
```

Rename a pass.

### `movePass` <sub>function</sub>

```ts
function movePass(project: Project, id: Id, by: -1 | 1): Project
```

Move a pass up (-1) or down (+1) in the order.

### `deletePass` <sub>function</sub>

```ts
function deletePass(project: Project, id: Id): Project
```

Delete a pass, and every chapter's progress in it.

### `addItem` <sub>function</sub>

```ts
function addItem(project: Project, passId: Id, text: string): { project: Project; id: Id }
```

Add a checklist item to a pass; returns its id too.

### `editItem` <sub>function</sub>

```ts
const editItem = (project: Project, passId: Id, itemId: Id, text: string): Project => …
```

Change an item's text.

### `deleteItem` <sub>function</sub>

```ts
function deleteItem(project: Project, passId: Id, itemId: Id): Project
```

Delete an item, and its ticks in every chapter.

### `toggleItem` <sub>function</sub>

```ts
function toggleItem(project: Project, chapterId: Id, passId: Id, itemId: Id): Project
```

Tick or untick one item for one chapter.

### `setPassDone` <sub>function</sub>

```ts
function setPassDone(project: Project, chapterId: Id, passId: Id, done: boolean): Project
```

Mark a chapter done (or not) in a pass: every item ticked, or none; a pass without items is marked whole.

### `PassState` <sub>interface</sub>

```ts
interface PassState {
  /** Items ticked (that still exist). */
  checked: number
  total: number
  done: boolean
}
```

How far one chapter is through one pass.

### `passState` <sub>function</sub>

```ts
function passState(pass: Pick<RevisionPass, 'id' | 'items'>, chapter: Pick<Chapter, 'passes'>): PassState
```

How far a chapter is through a pass.

### `passProgress` <sub>function</sub>

```ts
function passProgress(project: Pick<Project, 'chapterOrder' | 'chapters'>, pass: RevisionPass): { done: number; of: number }
```

Chapters done in a pass, of all chapters.

---

## src/features/revision/revisionStore.ts

[Source](../src/features/revision/revisionStore.ts)

### `useRevisionStore` <sub>const</sub>

```ts
const useRevisionStore
```

Which revision dialog is open.

### `changePasses` <sub>function</sub>

```ts
const changePasses = (fn: (p: Project) => Project, label: string, key?: string) => …
```

Change revision passes as one project undo step.
- `key`: Merges repeated small changes (typing a name) into one step.

---

## src/features/revision/suggestPasses.ts

[Source](../src/features/revision/suggestPasses.ts)

The companion suggesting revision passes and checklist items for this book:
the prompt (the title, chapter synopses and the passes already set up,
never the prose) and reading the reply. Suggestions are only offered.

### `PassSuggestion` <sub>interface</sub>

```ts
interface PassSuggestion {
  name: string
  items: string[]
}
```

One suggested pass: a name and what to check.

### `passMessages` <sub>function</sub>

```ts
function passMessages(project: Project): ChatMessage[]
```

The messages asking for revision passes that suit this book.

### `parsePassSuggestions` <sub>function</sub>

```ts
function parsePassSuggestions(reply: string, project: Pick<Project, 'passes'>): PassSuggestion[]
```

Read the reply: named passes with their items (blank and repeated ones
dropped), skipping names the project already has. Throws when the reply
isn't JSON.

---

## src/features/rhythm/RhythmStrip.tsx

[Source](../src/features/rhythm/RhythmStrip.tsx)

### `RhythmStrip` <sub>component</sub>

```ts
function RhythmStrip({ editor }: { editor: Editor })
```

Sentence rhythm: a bar for every sentence, as long as the sentence is,
level with where it starts and growing away from the text. Several in a
row of about the same length are drawn in the accent color. Hover for the
word count, click to select the sentence, right-click to hide it. Opt-in
(Story → Check → Word watch, Settings → Writing or the View menu).

---

## src/features/rhythm/rhythm.ts

[Source](../src/features/rhythm/rhythm.ts)

Sentence rhythm: how long each sentence of a chapter is, and where several
in a row come out about the same length. It shows a pattern and never says
whether it's a good one: a run can be exactly what a scene wants.

Worked out from the document alone; the strip (RhythmStrip.tsx) places the
bars beside the page.

### `Run` <sub>interface</sub>

```ts
interface Run {
  /** How many sentences. */
  count: number
  /** Words in the shortest and the longest of them. */
  min: number
  max: number
}
```

A stretch of sentences about the same length.

### `SentenceLength` <sub>interface</sub>

```ts
interface SentenceLength extends Span {
  words: number
  /** Start position of its paragraph in the document. */
  block: number
  run: Run | null
}
```

One sentence: where it is in the document, its length, and the run it's part of, if any.

### `RUN_MIN` <sub>const</sub>

```ts
const RUN_MIN = 4
```

Sentences in a row before it counts as a run.

### `sameLength` <sub>function</sub>

```ts
const sameLength = (min: number, max: number) => …
```

How far apart (words) lengths can be and still look the same: a fifth of the longest, at least one.

### `sentenceLengths` <sub>function</sub>

```ts
function sentenceLengths(text: string): (Span & { words: number })[]
```

A paragraph's sentences and their lengths, as offsets into it. “Why?” she asked. is one sentence.

### `findRuns` <sub>function</sub>

```ts
function findRuns(lengths: readonly number[]): [number, number][]
```

Runs of about the same length, as [first, past the last] indexes.

### `chapterRhythm` <sub>function</sub>

```ts
function chapterRhythm(doc: PMNode): SentenceLength[]
```

Every sentence of a chapter's paragraphs. Runs carry across paragraphs, and stop at scene breaks and headings.

### `rhythmTip` <sub>function</sub>

```ts
function rhythmTip({ words, run }: Pick<SentenceLength, 'words' | 'run'>): string
```

What a bar says when pointed at.

### `placeBars` <sub>function</sub>

```ts
function placeBars(tops: readonly number[], bottom: number, gap = 5): number[]
```

Place a paragraph's bars: each level with the line its sentence starts on
(`tops`), pushed down so they don't touch, or closer together when the
paragraph (which ends at `bottom`) hasn't the room.

---

## src/features/sampleHunt/AnswerCard.tsx

[Source](../src/features/sampleHunt/AnswerCard.tsx)

### `AnswerCard` <sub>component</sub>

```ts
function AnswerCard()
```

The answers to the sample story's hidden mistakes, in the chat: what each is, where, and whether it's been found or fixed.

---

## src/features/sampleHunt/planted.ts

[Source](../src/features/sampleHunt/planted.ts)

The mistakes hidden in the sample story on purpose, so a writer can see what
their model catches: five in the story, for a read of the whole book, and
five in the wording of its rough last chapter, for proofreading. Pure.

The sample's text (features/project/sampleProse.ts) holds each quote here
word for word; planted.test.ts keeps the two together.

### `Planted` <sub>interface</sub>

```ts
interface Planted {
  id: string
  /** `story`: for a read of the whole book. `wording`: for proofreading. */
  kind: 'story' | 'wording'
  /** The answer. */
  answer: string
  /** Where it is; the wrong one last. */
  places: FindingPlace[]
  /** The card that says otherwise, if one does. */
  entryId?: Id
}
```

One hidden mistake.

### `ROUGH_CHAPTER` <sub>const</sub>

```ts
const ROUGH_CHAPTER: Id = 'ch_7'
```

The chapter with the wording mistakes.

### `PLANTED` <sub>const</sub>

```ts
const PLANTED: readonly Planted[]
```

Every hidden mistake, in the order the answers are shown.

### `isSampleStory` <sub>function</sub>

```ts
const isSampleStory = (project: Pick<Project, 'codex' | 'chapters'>) => …
```

Whether a project is the sample story, or one started from it.

### `HuntResult` <sub>interface</sub>

```ts
interface HuntResult extends Planted {
  /** `found`: in the last read of the whole book. `fixed`: its words are gone. `hidden`: neither, yet. */
  state: 'found' | 'fixed' | 'hidden'
}
```

A mistake, and what's become of it.

### `huntResults` <sub>function</sub>

```ts
function huntResults(project: Pick<Project, 'chapters' | 'bookRead'>): HuntResult[]
```

How the hunt stands: every mistake with what's become of it.

### `ASK_ANSWERS` <sub>const</sub>

```ts
const ASK_ANSWERS = 'What mistakes are hidden here?'
```

What to say to see the answers.

### `huntScore` <sub>function</sub>

```ts
function huntScore(project: Project): string
```

A line on how a read of the whole book did, without giving the rest away; '' outside the sample story.

---

## src/features/savedPrompts/SavedPromptsDialog.tsx

[Source](../src/features/savedPrompts/SavedPromptsDialog.tsx)

### `SavedPromptsDialog` <sub>component</sub>

```ts
function SavedPromptsDialog()
```

Saved prompts (Story → Saved prompts), when open: the list, or one being written.

---

## src/features/savedPrompts/SlashMenu.tsx

[Source](../src/features/savedPrompts/SlashMenu.tsx)

### `SlashMenu` <sub>interface</sub>

```ts
interface SlashMenu {
  /** The list, to put over the message box; null when it's not wanted. */
  menu: React.ReactNode
  /** Takes the keys that move in the list. @returns whether it took this one. */
  onKey: (e: React.KeyboardEvent) => boolean
  /** For the message box, so a screen reader follows the list. */
  aria: { 'aria-controls'?: string; 'aria-activedescendant'?: string }
}
```

What the message box needs to show the menu and hand it its keys.

### `useSlashMenu` <sub>function</sub>

```ts
function useSlashMenu(text: string, onDone: () => void): SlashMenu
```

The writer's saved prompts, listed while the message is "/" and the start
of a name. The last row opens the dialog to write or change them.
- `onDone`: Clears the message once a row was chosen.

---

## src/features/savedPrompts/runSavedPrompt.ts

[Source](../src/features/savedPrompts/runSavedPrompt.ts)

Asking a saved prompt, with what it works on.

### `runSavedPrompt` <sub>function</sub>

```ts
function runSavedPrompt(call: PromptCall): boolean
```

Ask a saved prompt in the chat, opening the companion's window if it's
hidden. When something's missing, says what over the message box instead.
- **Returns:** whether it was asked.

---

## src/features/savedPrompts/savedPrompts.ts

[Source](../src/features/savedPrompts/savedPrompts.ts)

### `PromptScope` <sub>type</sub>

```ts
type PromptScope = 'chapter' | 'selection' | 'none'
```

What goes along with the request.

### `SavedPrompt` <sub>interface</sub>

```ts
interface SavedPrompt {
  id: string
  name: string
  /** What the companion is asked. */
  text: string
  on: PromptScope
  /** The answer is prose to put in the chapter, not talk: it comes as a draft card. */
  draft?: boolean
}
```

One of the writer's own requests. Kept on this computer, for every book.

### `PROMPT_SCOPES` <sub>const</sub>

```ts
const PROMPT_SCOPES: readonly { value: PromptScope; label: string }[]
```

What a prompt works on, as the editor lists it.

### `NAME_MAX` <sub>const</sub>

```ts
const NAME_MAX = 40
```

Longest name kept.

### `TEXT_MAX` <sub>const</sub>

```ts
const TEXT_MAX = 4000
```

Longest request kept.

### `plain` <sub>function</sub>

```ts
function plain(text: string): string
```

A name or message for comparing: case, curly quotes, extra spaces and closing punctuation (dictation adds a full stop) don't matter.

### `nameProblem` <sub>function</sub>

```ts
function nameProblem(name: string, prompts: readonly SavedPrompt[], id?: string): string | null
```

Why a name can't be used, or null when it can.

### `PromptCall` <sub>interface</sub>

```ts
interface PromptCall {
  prompt: SavedPrompt
  extra: string
}
```

A message that calls a prompt: which one, and anything added to it.

### `calledPrompt` <sub>function</sub>

```ts
function calledPrompt(message: string, prompts: readonly SavedPrompt[]): PromptCall | null
```

The prompt a message calls, or null when it's just a message. Only the
whole name counts, so mentioning one in a sentence never sets it off. More
can follow a colon ("Punch up: only the ending"), or a slash's name
("/punch up only the ending").

### `readSavedPrompts` <sub>function</sub>

```ts
function readSavedPrompts(value: unknown): SavedPrompt[]
```

Saved prompts as read back, dropping anything malformed.

---

## src/features/savedPrompts/savedPromptsStore.ts

[Source](../src/features/savedPrompts/savedPromptsStore.ts)

### `PromptDraft` <sub>type</sub>

```ts
type PromptDraft = Omit<SavedPrompt, 'id'> & { id?: string }
```

What the dialog has open: a prompt being written (no id yet, or an existing one's), or null for the list.

### `useSavedPromptsStore` <sub>const</sub>

```ts
const useSavedPromptsStore
```

The writer's saved prompts (on this computer, for every book) and their dialog.

---

## src/features/sceneDraft/DraftTools.tsx

[Source](../src/features/sceneDraft/DraftTools.tsx)

### `DraftTools` <sub>component</sub>

```ts
function DraftTools({ text, draftOf }: { text: string; draftOf: NonNullable<ConversationTurn['draftOf']> })
```

On a scene's draft: put it in the scene (after anything written there), whatever is open.

---

## src/features/sceneDraft/draftScene.ts

[Source](../src/features/sceneDraft/draftScene.ts)

"Draft this scene": the companion writes a first draft from the scene's
summary, point of view and cast. It comes as a draft card in the chat, and
goes into the scene only when the writer puts it there.

### `draftScene` <sub>function</sub>

```ts
function draftScene(request: SceneRequest): string | null
```

Draft a scene in the chat; several take turns, each following on from the last.
- **Returns:** null once it's under way, or why it can't be.

---

## src/features/sceneDraft/placeDraft.ts

[Source](../src/features/sceneDraft/placeDraft.ts)

Putting a scene's draft in its place in the chapter, when the writer says so.

### `draftParagraphs` <sub>function</sub>

```ts
function draftParagraphs(text: string): JSONContent[]
```

A draft's paragraphs, with *words* in italics.

### `holdsDraft` <sub>function</sub>

```ts
function holdsDraft(sceneText: string, draft: string): boolean
```

Whether a scene's text has a draft in it already, as it was drafted.

### `draftPlace` <sub>function</sub>

```ts
function draftPlace(editor: Editor, sceneKey: string): { from: number; to: number } | null
```

Where a scene's draft goes: after its text, in place of the blank lines there. Null when the scene is gone.

### `placeDraft` <sub>function</sub>

```ts
async function placeDraft(chapterId: Id, sceneKey: string, text: string): Promise<boolean>
```

Put a draft in its scene, as one undo step, opening the chapter if needed.
- **Returns:** false when the scene isn't there any more.

---

## src/features/sceneDraft/sceneBrief.ts

[Source](../src/features/sceneDraft/sceneBrief.ts)

A first draft of a scene, the pure parts: what there is to draft it from
(its summary, point of view, cast and the scenes either side), what the
companion is asked, and where the draft goes.

### `SceneRequest` <sub>interface</sub>

```ts
interface SceneRequest {
  chapterId: Id
  /** Its number in the chapter; may be left out when there's only one. */
  scene?: number
  /** What happens, or more about it, in the writer's words. */
  brief?: string
  /** How long, if they said. */
  words?: number
}
```

Which scene to draft, and anything the writer said about it.

### `SceneBrief` <sub>interface</sub>

```ts
interface SceneBrief {
  chapterId: Id
  sceneKey: string
  number: number
  /** "scene 2 of “Ashfall”", or "“Ashfall”" for a chapter that's one scene. */
  label: string
  /** What happens in it. */
  plan: string
  /** Whose eyes it's seen through. */
  pov?: CodexEntry
  /** Who and what the plan names, and whoever it's seen through. */
  cast: CodexEntry[]
  /** Words there already: the draft carries on from them. */
  written: number
  /** Its text so far. */
  text: string
  /** The scenes either side, in a line, so the draft joins them up. */
  before?: string
  after?: string
  /** About how many words to write. */
  words: number
}
```

What a scene is drafted from.

### `sceneBrief` <sub>function</sub>

```ts
function sceneBrief(project: Project, { chapterId, scene: number, brief, words }: SceneRequest): SceneBrief | { problem: string }
```

Gather what a scene is drafted from, or say why it can't be.

### `ending` <sub>function</sub>

```ts
function ending(text: string, max: number): string
```

The end of a text, from the start of a paragraph when there's one near.

### `sceneMessages` <sub>function</sub>

```ts
function sceneMessages(brief: SceneBrief, given: { context: string; before: string; style?: HouseStyle }): ChatMessage[]
```

What the companion is asked for a draft.

### `cleanDraft` <sub>function</sub>

```ts
function cleanDraft(reply: string): string
```

A reply as prose alone: without its thinking, a fence, a title or scene breaks.

### `draftLength` <sub>function</sub>

```ts
const draftLength = (text: string) => …
```

How a draft compares with what was asked, for its caption.

### `scenesToDraft` <sub>function</sub>

```ts
function scenesToDraft(project: Project, chapterId: Id): (number | undefined)[]
```

Which scenes "draft this chapter" means: every planned one not written yet, else the chapter's one scene (or none in particular).

---

## src/features/scenes/SceneBreakView.tsx

[Source](../src/features/scenes/SceneBreakView.tsx)

### `SceneBreakView` <sub>component</sub>

```ts
function SceneBreakView({ node, selected, editor, getPos }: NodeViewProps)
```

A scene break on the page: ⁂, and under it a quiet field for the next
scene's one-line summary, and whose eyes it's seen through if not the
chapter's (each shown when it's set, or on hover). Summaries
are chapter data, so editing one is a project undo step, like the synopsis.

---

## src/features/scenes/editableSceneBreak.ts

[Source](../src/features/scenes/editableSceneBreak.ts)

### `EditableSceneBreak` <sub>const</sub>

```ts
const EditableSceneBreak
```

The scene break as the chapter editor draws it: ⁂ with the next scene's summary field (`SceneBreakView`).

---

## src/features/scenes/openScene.ts

[Source](../src/features/scenes/openScene.ts)

### `openScene` <sub>function</sub>

```ts
async function openScene(chapterId: Id, key: string): Promise<boolean>
```

Open a chapter at one of its scenes: the cursor goes to the start of the
scene (just after its break, or the chapter's start for the opening scene),
scrolled into view.

---

## src/features/scenes/scenes.ts

[Source](../src/features/scenes/scenes.ts)

Scenes inside chapters: a chapter's text split at its scene breaks, each
scene with a key, a one-line summary (`Chapter.sceneSummaries`), its text
and word count. Pure, so the outline, timeline and cast strip share it.

### `OPENING_SCENE` <sub>const</sub>

```ts
const OPENING_SCENE = 'opening'
```

The key of the scene before a chapter's first break.

### `Scene` <sub>interface</sub>

```ts
interface Scene {
  /** `opening`, or the id of the break it follows. */
  key: string
  /** Its place in the chapter, from 1. */
  number: number
  summary: string
  /** Plain text, one paragraph per line. */
  text: string
  words: number
}
```

One scene of a chapter.

### `chapterScenes` <sub>function</sub>

```ts
function chapterScenes(chapter: Pick<Chapter, 'content' | 'sceneSummaries'>): Scene[]
```

A chapter's scenes, in order, with their summaries. A chapter without breaks is one scene.

### `sceneLabel` <sub>function</sub>

```ts
function sceneLabel(scene: Pick<Scene, 'number' | 'summary'>): string
```

A scene's name for lists: "Scene 2", with its summary if it has one.

### `sceneIndexAt` <sub>function</sub>

```ts
function sceneIndexAt(content: JSONContent, breaksBefore: number): number
```

Which scene a position in a chapter's document falls in, counting the
breaks before it (0 is the first scene). `breaksBefore` comes from the
editor, so the answer matches `chapterScenes` numbering less the opening
scene when a chapter opens with a break.

### `sceneCast` <sub>function</sub>

```ts
function sceneCast(scene: Pick<Scene, 'text'>, codex: Record<Id, CodexEntry>, pov?: Id): Id[]
```

Who and what a scene mentions: entry ids by mentions, most first. Whoever
it's seen through (`pov`) is in it even unnamed, as an "I" would be.

### `withSummary` <sub>function</sub>

```ts
function withSummary(summaries: Record<string, string> | undefined, key: string, summary: string): Record<string, string>
```

Summaries with one scene's changed; an empty summary is removed.

---

## src/features/search/SearchPanel.tsx

[Source](../src/features/search/SearchPanel.tsx)

### `SearchPanel` <sub>component</sub>

```ts
function SearchPanel()
```

Project-wide search (Ctrl+Shift+F), shown in place of the binder.
Searches every chapter and the codex; clicking a chapter match opens it
with the find bar on that match. Replace all changes chapters only.

---

## src/features/search/replaceInProject.ts

[Source](../src/features/search/replaceInProject.ts)

### `ReplaceSummary` <sub>interface</sub>

```ts
interface ReplaceSummary {
  chapters: number
  replaced: number
}
```

What a project-wide replace changed.

### `replaceInProject` <sub>function</sub>

```ts
async function replaceInProject(options: FindOptions, replacement: string): Promise<ReplaceSummary>
```

Replace every match in every chapter. Codex entries are left alone.

Each affected chapter is snapshotted first ("Before replacing …"), so the
change can be undone per chapter from its snapshots. The chapter open in the
editor is changed through the editor, so Ctrl+Z also undoes it there.

### `replaceInChapters` <sub>function</sub>

```ts
async function replaceInChapters(ids: readonly Id[], options: FindOptions, replacement: string, label: string): Promise<ReplaceSummary>
```

Replace every match in the given chapters (the ones without a match are
skipped), snapshotting each changed chapter first under `label`. The chapter
open in the editor is changed through the editor, so Ctrl+Z also undoes it
there. Shared by project replace and renaming a codex entry everywhere.

---

## src/features/search/searchProject.ts

[Source](../src/features/search/searchProject.ts)

Project-wide search and replace: every chapter's text plus the codex.

Chapters are searched as ProseMirror documents with the editor's own
`findMatches`, so "match 3 in chapter 2" here is exactly match 3 when that
chapter's find bar opens. Parsed documents are cached per content object,
which changes on every edit, so the cache never goes stale.

### `Snippet` <sub>interface</sub>

```ts
interface Snippet {
  before: string
  match: string
  after: string
}
```

A short piece of text around a match, split so the match can be highlighted.

### `ChapterHit` <sub>interface</sub>

```ts
interface ChapterHit extends Snippet {
  index: number
}
```

One match in a chapter. `index` is its number in the chapter (document order).

### `ChapterResult` <sub>interface</sub>

```ts
interface ChapterResult {
  chapterId: Id
  title: string
  hits: ChapterHit[]
}
```

All matches in one chapter.

### `CodexHit` <sub>interface</sub>

```ts
interface CodexHit extends Snippet {
  /** "Name", "Also known as", "Summary", a custom field's name, or "With Voss" for a note on them both. */
  field: string
}
```

One match in a codex entry: which part of it, and the text around the match.

### `CodexResult` <sub>interface</sub>

```ts
interface CodexResult {
  entryId: Id
  name: string
  kind: CodexEntry['kind']
  hits: CodexHit[]
}
```

All matches in one codex entry.

### `ProjectSearchResults` <sub>interface</sub>

```ts
interface ProjectSearchResults {
  chapters: ChapterResult[]
  codex: CodexResult[]
  /** Total matches in chapters (the ones replace would change). */
  chapterMatches: number
  /** Total matches in the codex. */
  codexMatches: number
}
```

Everything found, chapters in binder order, then codex entries by name.

### `chapterDoc` <sub>function</sub>

```ts
function chapterDoc(content: JSONContent): PMNode | null
```

The chapter's content as a ProseMirror document, or null if it doesn't fit
the schema (it is then skipped rather than breaking the whole search).

### `snippet` <sub>function</sub>

```ts
function snippet(text: string, start: number, end: number): Snippet
```

Cut a snippet out of `text` around [start, end), trimmed to whole words.

### `noteHome` <sub>function</sub>

```ts
function noteHome(codex: Project['codex'], rel: Pick<Relationship, 'from' | 'to'>): Id | null
```

The entry a note on two linked cards is found under: the one the link was drawn from, or the other when that's a chapter or a canvas note.

### `searchProject` <sub>function</sub>

```ts
function searchProject(project: Project, options: FindOptions): ProjectSearchResults
```

Search the whole project.
- **Returns:** empty results for an empty query.

### `ReplacedDoc` <sub>interface</sub>

```ts
interface ReplacedDoc {
  content: JSONContent
  wordCount: number
  replaced: number
}
```

The result of replacing in one chapter's document.

### `replaceInDoc` <sub>function</sub>

```ts
function replaceInDoc(doc: PMNode, options: FindOptions, replacement: string): ReplacedDoc | null
```

Replace every match in a chapter document, keeping each match's formatting
(same rules as the editor's Replace all).
- **Returns:** null if there was nothing to replace.

---

## src/features/search/searchStore.ts

[Source](../src/features/search/searchStore.ts)

### `useSearchStore` <sub>const</sub>

```ts
const useSearchStore
```

Project search state: open/closed, query, replacement and options.

---

## src/features/series/SeriesDialog.tsx

[Source](../src/features/series/SeriesDialog.tsx)

### `SeriesDialog` <sub>component</sub>

```ts
function SeriesDialog()
```

The Series dialog: make the open book the first of a series, or, in one, its books.

---

## src/features/series/seriesActions.ts

[Source](../src/features/series/seriesActions.ts)

Making a series and working in one: a book becomes the first of a series
(a copy in a new series folder, the book's own folder left as it was),
books are added (sharing the world) and opened, the series renamed and its
books put in order. See domain/series.ts for what's shared.

### `makeSeries` <sub>function</sub>

```ts
async function makeSeries(title: string, parent: string): Promise<void>
```

Make the open book the first of a new series, in a folder named after the
series inside `parent`. The book's folder (if it has one) stays as it was;
its chapters' snapshots come along. The copy is what's open afterwards.
@throws When the name is missing, the folder is taken, or saving fails.

### `addBook` <sub>function</sub>

```ts
async function addBook(title: string): Promise<void>
```

Add a book to the open book's series, sharing its world, and open it (the
open book is saved first).
@throws When the open book isn't in a series, or saving fails.

### `renameSeries` <sub>function</sub>

```ts
function renameSeries(title: string): void
```

Rename the open book's series (an empty name is ignored).

### `moveBookTo` <sub>function</sub>

```ts
function moveBookTo(bookId: Id, toIndex: number): void
```

Move a book of the series to `toIndex` in reading order (facts that change follow the new order).

---

## src/features/series/seriesStore.ts

[Source](../src/features/series/seriesStore.ts)

### `useSeriesStore` <sub>const</sub>

```ts
const useSeriesStore
```

Whether the Series dialog (make a series, or its books) is open.

---

## src/features/skinEditor/SkinCard.tsx

[Source](../src/features/skinEditor/SkinCard.tsx)

### `SkinCard` <sub>component</sub>

```ts
function SkinCard({ theme, selected, onSelect }: { theme: ThemeDefinition; selected: boolean; onSelect: () => void })
```

A skin as a small picture of the app, drawn with its own colors and fonts.

---

## src/features/skinEditor/SkinEditor.tsx

[Source](../src/features/skinEditor/SkinEditor.tsx)

### `SkinEditor` <sub>component</sub>

```ts
function SkinEditor()
```

The skin editor: a panel beside the work (not a modal, so the whole app
shows the changes as they're made). Change a skin's colors, fonts,
companion bubbles and shapes, check that its text stays readable, and save
it as your own. Opened from Settings → Appearance.

---

## src/features/skinEditor/fields.ts

[Source](../src/features/skinEditor/fields.ts)

What the skin editor lets the writer change, grouped as the editor shows
it. Colors get a color picker; sizes and amounts a short list of steps.
Shadows and the gradients some skins use for menus stay the base skin's
(they're hard to edit well and rarely the point).

### `ColorFieldDef` <sub>interface</sub>

```ts
interface ColorFieldDef {
  kind: 'color'
  token: TokenName
  label: string
}
```

A token edited with the color picker.

### `StepFieldDef` <sub>interface</sub>

```ts
interface StepFieldDef {
  kind: 'steps'
  token: TokenName
  label: string
  /** The values on offer (CSS values, e.g. `12px`, `10%`, `0.4`). */
  steps: string[]
  /** How a step is shown, if not as itself. */
  show?: (value: string) => string
}
```

A token edited by choosing one of a few steps.

### `FieldDef` <sub>type</sub>

```ts
type FieldDef = ColorFieldDef | StepFieldDef
```

One field of the editor.

### `FieldGroup` <sub>interface</sub>

```ts
interface FieldGroup {
  id: string
  title: string
  /** One line on what the group changes. */
  note?: string
  fields: FieldDef[]
}
```

A group of fields under a heading.

### `COLOR_GROUPS` <sub>const</sub>

```ts
const COLOR_GROUPS: FieldGroup[]
```

The color groups, in the order the editor shows them.

### `COMPANION_GROUP` <sub>const</sub>

```ts
const COMPANION_GROUP: FieldGroup
```

The companion window: bubbles and portrait.

### `SHAPE_GROUP` <sub>const</sub>

```ts
const SHAPE_GROUP: FieldGroup
```

Shapes: corners and how much the glass blurs.

---

## src/features/skinEditor/skinEditorStore.ts

[Source](../src/features/skinEditor/skinEditorStore.ts)

### `useSkinEditorStore` <sub>const</sub>

```ts
const useSkinEditorStore = create<SkinEditorState>()(() => ({ draft: null, isNew: false, dirty: false }))
```

The skin editor: the draft it edits. Shown by SkinEditor.tsx.

### `openSkinEditor` <sub>function</sub>

```ts
function openSkinEditor(skinId = prefs().skin): void
```

Open the editor on a skin: the writer's own is edited in place; a built-in
one starts a new skin made from it. Defaults to the skin in use. Does
nothing while the editor is open.

### `editDraft` <sub>function</sub>

```ts
function editDraft(change: (draft: CustomSkin) => CustomSkin): void
```

Change the draft.

### `setDraftToken` <sub>function</sub>

```ts
function setDraftToken(token: TokenName, value: string | null): void
```

Set a token (null puts back the base skin's value). Unsafe values are ignored.

### `setDraftFont` <sub>function</sub>

```ts
function setDraftFont(role: FontRole, id: string | null): void
```

Set a font role (null follows the base skin).

### `saveDraft` <sub>function</sub>

```ts
function saveDraft(): void
```

Save the draft (and choose it), keeping the editor open.

### `closeSkinEditor` <sub>function</sub>

```ts
async function closeSkinEditor(): Promise<boolean>
```

Close the editor and show the chosen skin again, dropping unsaved changes
(asks first when there are some).
- **Returns:** false if the writer chose to keep editing.

### `chooseSkin` <sub>function</sub>

```ts
async function chooseSkin(id: string): Promise<void>
```

Choose a skin, closing the editor first if it's open.

### `duplicateSkin` <sub>function</sub>

```ts
async function duplicateSkin(id: string): Promise<void>
```

Copy one of the writer's skins (or a built-in one) as a new skin of theirs, and choose it.

### `deleteSkin` <sub>function</sub>

```ts
async function deleteSkin(id: string): Promise<void>
```

Delete one of the writer's skins, after asking; the skin it was made from is chosen if it was in use.

### `exportSkin` <sub>function</sub>

```ts
async function exportSkin(id: string): Promise<string | null>
```

Save one of the writer's skins as a `.inkwell-skin.json` file to share.

### `importSkin` <sub>function</sub>

```ts
async function importSkin(): Promise<string | null>
```

Add a skin from a `.inkwell-skin.json` file and choose it.
- **Returns:** its name, or null if cancelled.

### `isBuiltInSkin` <sub>function</sub>

```ts
const isBuiltInSkin = (id: string) => …
```

Whether a skin id is one of the built-in skins (they can't be edited or deleted).

---

## src/features/smallLunaris/SmallLunaris.tsx

[Source](../src/features/smallLunaris/SmallLunaris.tsx)

### `SmallLunaris` <sub>component</sub>

```ts
function SmallLunaris({ chapters }: { chapters: boolean })
```

Small Lunaris in her pajamas, sitting on a little shelf with her feet
dangling (opt-in). She watches while you type, lies down to sleep when
nothing happens, and is delighted at the day's word goal. Click her and she
hugs her knees, carry her somewhere else, or right-click for her socks. She
gets her feet out of the way when the mouse comes near them. Only for companions who look like her.
- `props.chapters`: whether the chapters are showing: her usual place is on their word count.

---

## src/features/smallLunaris/look.ts

[Source](../src/features/smallLunaris/look.ts)

### `HEAD` <sub>const</sub>

```ts
const HEAD
```

Her heads: the first four are in the pajamas' picture, the rest in lunaris-faces.webp, in its order.

### `Feet` <sub>type</sub>

```ts
type Feet = 'socks' | 'bare'
```

What's on her feet.

### `Look` <sub>interface</sub>

```ts
interface Look {
  /** Parts from pajamas.json, the farthest back first. Those that start with `=` stay where they are when she's drawn higher, and `@6` is 6 dots lower. */
  parts: string[]
  /** Her head, over the rest; null when it's in the picture already. */
  head: number | null
  /** How many dots lower the head is. */
  nod: number
  /** How many dots higher all of her is: on her knees she's on the edge, not hanging from it. */
  up: number
  /** Lying down, which takes up more room. */
  lying: boolean
}
```

What to draw.

### `Life` <sub>interface</sub>

```ts
interface Life { …
```

What's happened, and when (ms, on the clock `look` is asked with).

### `DOZE_AFTER` <sub>const</sub>

```ts
const DOZE_AFTER = 120_000
```

She dozes off when nothing's happened for this long.

### `POKE_GAP` <sub>const</sub>

```ts
const POKE_GAP = 4000
```

Clicks closer together than this are in a row.

### `newLife` <sub>function</sub>

```ts
const newLife = (now: number, feet: Feet = 'socks'): Life => …
```

Nothing has happened yet, except that somebody is here.

### `asleep` <sub>function</sub>

```ts
const asleep = (life: Life, now: number): boolean => …
```

Whether she's asleep, or on her way there.

### `changes` <sub>function</sub>

```ts
const changes = (to: Feet): Step[] => …
```

How she gets her socks off, or on again.

### `live` <sub>function</sub>

```ts
function live(life: Life, ms: number, still = false): void
```

Moves her along: a step closer to the pose she's going for, a change of
socks that's begun or done, a stretch that's due. Asked before every look.
- `still`: no moving around (the system asks for less motion): she's just there.

### `see` <sub>function</sub>

```ts
function see(life: Life, ms: number): boolean
```

Somebody's there. Gives true if that woke her up.

### `look` <sub>function</sub>

```ts
function look(life: Life, ms: number, still = false): Look
```

How she looks now. Call `live` first.

### `rest` <sub>function</sub>

```ts
function rest(life: Life, ms: number, still = false): number
```

How long until she may look different, in ms: a few times a second while she's awake, seldom while she sleeps, and 0 for not until something happens.

---

## src/features/smallLunaris/place.ts

[Source](../src/features/smallLunaris/place.ts)

Where small Lunaris sits, and what she has on her feet.

### `PICTURE` <sub>const</sub>

```ts
const PICTURE
```

Her picture, in dots: its size, and the box she fills in it (the row she
sits on is 143). Her socks, when they're off, are to the left of it, and lying
down she's wider than it on both sides.

### `Screen` <sub>type</sub>

```ts
type Screen = { width: number; height: number; ratio: number }
```

The window, in px, and how many screen pixels one of those is.

### `dotOf` <sub>function</sub>

```ts
const dotOf = (win: Screen) => …
```

One dot in px. Always whole screen pixels, or her dots come out uneven and blurry.

### `placed` <sub>function</sub>

```ts
function placed(spot: SmallLunarisSpot, win: Screen): Corner
```

Where the picture's top left corner goes for a place the writer chose, kept inside the window.

### `inWindow` <sub>function</sub>

```ts
function inWindow(at: Corner, win: Screen): Corner
```

A corner moved so all of her is in the window, on a whole screen pixel.

### `spotOf` <sub>function</sub>

```ts
function spotOf(at: Corner, win: Screen): SmallLunarisSpot
```

A corner as a place to keep: from the nearer side and from below, so it holds when the window changes size.

### `Strip` <sub>type</sub>

```ts
type Strip = { left: number; right: number; top: number }
```

The strip with the word count, under the chapters: its left and right, and its top line.

### `homeSpot` <sub>function</sub>

```ts
function homeSpot(strip: Strip | null, rail: number, win: Screen): Corner
```

Where she sits until she's carried off: on the word count's top line, at its
left (smallLunaris.css makes the strip tall enough for her feet), or at the
window's foot while the chapters aren't showing.
- `rail`: the rail's right edge, in px.

### `liesAt` <sub>function</sub>

```ts
function liesAt(left: number, strip: Strip | null, win: Screen): number | null
```

How far the picture's left moves for her to lie down in the window, or on the
word count if that's where she sits. Null when that's too narrow.

### `byHerFeet` <sub>function</sub>

```ts
function byHerFeet(box: { left: number; right: number; top: number; bottom: number }, at: Corner, win: Screen): boolean
```

Whether a point, or a box, is in front of or close to her feet and legs.

### `onStrip` <sub>function</sub>

```ts
function onStrip(at: Corner, strip: Strip, win: Screen): boolean
```

Whether she's been put down on the word count's top line, or close enough to mean it.

### `feetOn` <sub>function</sub>

```ts
function feetOn(feet: SmallLunarisFeet, now: Date): 'socks' | 'bare'
```

Socks or bare feet today: what the writer chose, or one or the other by the day.

---

## src/features/snapshots/DiffView.tsx

[Source](../src/features/snapshots/DiffView.tsx)

### `DiffView` <sub>component</sub>

```ts
function DiffView({ comparison, since }: { comparison: Comparison; since: string })
```

A comparison of two versions of a chapter: added and removed words, then
the changed paragraphs (added text marked, removed struck through) with
long unchanged stretches folded away.
- `since`: Leads the summary, e.g. "Since this snapshot".

---

## src/features/snapshots/SnapshotsDialog.tsx

[Source](../src/features/snapshots/SnapshotsDialog.tsx)

### `SnapshotsDialog` <sub>component</sub>

```ts
function SnapshotsDialog()
```

Lists, takes, previews, restores and deletes snapshots of one chapter.

---

## src/features/snapshots/WhatChangedDialog.tsx

[Source](../src/features/snapshots/WhatChangedDialog.tsx)

### `WhatChangedDialog` <sub>component</sub>

```ts
function WhatChangedDialog()
```

What changed this sitting, or in the last one, chapter by chapter.

---

## src/features/snapshots/compare.ts

[Source](../src/features/snapshots/compare.ts)

Compare two versions of a chapter for the snapshot diff view.

Paragraphs are matched first (so a moved or untouched paragraph stays
whole), then each edited paragraph is diffed word by word. Uses jsdiff's
Myers algorithm, which stays fast on chapter-sized text.

### `DiffPart` <sub>interface</sub>

```ts
interface DiffPart {
  kind: 'same' | 'added' | 'removed'
  text: string
}
```

A run of text within a paragraph.

### `DiffParagraph` <sub>interface</sub>

```ts
interface DiffParagraph {
  kind: 'same' | 'added' | 'removed' | 'changed'
  parts: DiffPart[]
}
```

One paragraph of the comparison. `changed` ones hold a word-level diff.

### `Comparison` <sub>interface</sub>

```ts
interface Comparison {
  paragraphs: DiffParagraph[]
  addedWords: number
  removedWords: number
  /** True when nothing differs. */
  identical: boolean
}
```

The whole comparison, plus word totals.

### `paragraphsOf` <sub>function</sub>

```ts
function paragraphsOf(doc: JSONContent): string[]
```

A document's non-empty paragraphs as plain text.

### `compareParagraphs` <sub>function</sub>

```ts
function compareParagraphs(before: string[], after: string[]): Comparison
```

Compare `before` (e.g. a snapshot) with `after` (e.g. the chapter now), paragraph by paragraph.

### `compareDocs` <sub>function</sub>

```ts
function compareDocs(before: JSONContent, after: JSONContent): Comparison
```

Compare two chapter documents.

### `DiffRow` <sub>type</sub>

```ts
type DiffRow = { paragraph: DiffParagraph } | { hidden: number }
```

A stretch of the comparison to show, or a count of unchanged paragraphs hidden between changes.

### `collapseUnchanged` <sub>function</sub>

```ts
function collapseUnchanged(paragraphs: DiffParagraph[], context = 1): DiffRow[]
```

Collapse long runs of unchanged paragraphs, keeping `context` paragraphs
around each change so edits can be read in place.

---

## src/features/snapshots/sessions.ts

[Source](../src/features/snapshots/sessions.ts)

Sittings (sessions) and what changed in them. The first time a sitting
changes a chapter, the chapter as it stood is kept as a session snapshot
(see `captureSessionStart` in snapshotStore). Comparing those gives "what
changed this sitting" and "what the last sitting changed", per chapter.
A sitting starts when the app opens a project.

### `currentSession` <sub>function</sub>

```ts
const currentSession = () => …
```

This sitting's id.

### `startSession` <sub>function</sub>

```ts
function startSession(): void
```

Start a new sitting (another project was opened).

### `firstChangeThisSitting` <sub>function</sub>

```ts
function firstChangeThisSitting(chapterId: Id): boolean
```

Note that this sitting changed a chapter; true the first time for that chapter.

### `SESSIONS_KEPT` <sub>const</sub>

```ts
const SESSIONS_KEPT = 5
```

Session snapshots kept per chapter; older ones are dropped.

### `keepRecentSessions` <sub>function</sub>

```ts
function keepRecentSessions(list: Snapshot[]): Snapshot[]
```

A chapter's snapshots (newest first) with only the newest `SESSIONS_KEPT` session snapshots kept.

### `SittingView` <sub>type</sub>

```ts
type SittingView = 'this' | 'last'
```

Which sitting to look at.

### `SittingChange` <sub>interface</sub>

```ts
interface SittingChange {
  before: JSONContent
  after: JSONContent
  /** When the sitting being looked at began changing this chapter (ISO). */
  since: string
}
```

Two versions of a chapter to compare, and when the earlier one was kept.

### `sittingChange` <sub>function</sub>

```ts
function sittingChange(list: Snapshot[], now: JSONContent, view: SittingView, current = currentSession()): SittingChange | undefined
```

What to compare for one chapter (snapshots newest first, `now` its text).
This sitting: where it stood when this sitting first changed it, against
now. The last sitting: the newest earlier sitting's start, against where
this sitting began (or now, if this sitting hasn't touched it). Nothing
when there's no such sitting.

---

## src/features/snapshots/snapshotStore.ts

[Source](../src/features/snapshots/snapshotStore.ts)

### `putChapterText` <sub>function</sub>

```ts
function putChapterText(chapterId: Id, content: JSONContent): void
```

Replace a chapter's text: through the editor when it's open there (so Ctrl+Z
undoes it and it shows at once), else in the project. Take a snapshot first
when the old text should be kept.

### `useSnapshotStore` <sub>const</sub>

```ts
const useSnapshotStore
```

Saved chapter versions, per chapter.

---

## src/features/snapshots/whatChangedStore.ts

[Source](../src/features/snapshots/whatChangedStore.ts)

### `useWhatChangedStore` <sub>const</sub>

```ts
const useWhatChangedStore
```

Whether "What changed" is open.

---

## src/features/spellcheck/DictionariesPanel.tsx

[Source](../src/features/spellcheck/DictionariesPanel.tsx)

### `DictionariesPanel` <sub>component</sub>

```ts
function DictionariesPanel()
```

Settings → Writing → Spelling: the dictionaries the writer added, with
Add a dictionary… and a way to remove each.

---

## src/features/spellcheck/dictionariesStore.ts

[Source](../src/features/spellcheck/dictionariesStore.ts)

The dictionaries the writer added, for the House style and Settings
dialogs: listing them, adding one (Add a dictionary…) and removing one.
They're kept on this computer for every book (engine/ownDictionaries.ts).

### `useDictionariesStore` <sub>const</sub>

```ts
const useDictionariesStore = create<DictionariesState>()(() => ({ own: null }))
```

The added dictionaries (the spellchecker re-checks when they change).

### `loadOwnDictionaries` <sub>function</sub>

```ts
async function loadOwnDictionaries(): Promise<void>
```

Look up the added dictionaries.

### `addDictionaries` <sub>function</sub>

```ts
async function addDictionaries(found: ReadDictionary[]): Promise<OwnDictionaryInfo[]>
```

Keep dictionaries read from the writer's files. One with an id already
added replaces it; a name already used by another gets its id added.
- **Returns:** what was added.

### `removeDictionary` <sub>function</sub>

```ts
async function removeDictionary(id: string): Promise<void>
```

Remove an added dictionary from this computer.

### `chooseDictionary` <sub>function</sub>

```ts
async function chooseDictionary(): Promise<OwnDictionaryInfo[] | null>
```

Spelling → Add a dictionary…: choose a dictionary extension (.oxt, .xpi,
.zip) or a Hunspell .aff or .dic file, and keep what's in it.
- **Returns:** what was added, or null if cancelled.

---

## src/features/spellcheck/dictionaryFiles.ts

[Source](../src/features/spellcheck/dictionaryFiles.ts)

Reading a Hunspell dictionary the writer chose (Spelling → Add a
dictionary…): a LibreOffice extension (.oxt), a Firefox/Thunderbird one
(.xpi) or a .zip, which may hold several, or a lone `.aff` and `.dic` pair.

Hunspell files come in many encodings (the `.aff` file's `SET` line says
which). Inkwell keeps them all as UTF-8, so each is decoded and its `SET`
line rewritten.

### `ReadDictionary` <sub>interface</sub>

```ts
interface ReadDictionary {
  /** From the file name, e.g. `de_DE_frami`. */
  id: string
  /** e.g. "German (Germany)". */
  name: string
  aff: string
  dic: string
}
```

A dictionary ready to keep: its id, name and files as UTF-8 text.

### `affEncoding` <sub>function</sub>

```ts
function affEncoding(aff: Uint8Array): string
```

The `.aff` file's declared encoding (Hunspell's default is ISO 8859-1).

### `decoderLabel` <sub>function</sub>

```ts
function decoderLabel(encoding: string): string
```

A TextDecoder label for a Hunspell encoding name: `ISO8859-15` → `iso-8859-15`, `microsoft-cp1251` → `windows-1251`.

### `dictionaryId` <sub>function</sub>

```ts
const dictionaryId = (fileName: string) => …
```

A dictionary id from a file name: letters, digits, `_` and `-` only.

### `readDictionaryPair` <sub>function</sub>

```ts
function readDictionaryPair(name: string, aff: Uint8Array, dic: Uint8Array): ReadDictionary
```

One dictionary from its two files, decoded and marked UTF-8.
- `name`: Either file's name (for the id and name).
@throws if the word list isn't a Hunspell one or the encoding is unknown.

### `dictionariesInPackage` <sub>function</sub>

```ts
function dictionariesInPackage(fileName: string, bytes: Uint8Array): ReadDictionary[]
```

Every dictionary in an extension or zip: each `.aff` with a `.dic` of the
same name beside it. Hyphenation and thesaurus files are left out.
@throws if the file isn't a zip or holds no dictionary.

---

## src/features/spellcheck/engine/hunspellCore.ts

[Source](../src/features/spellcheck/engine/hunspellCore.ts)

The actual checking logic, on top of Hunspell itself compiled to
WebAssembly (hunspell-wasm, used under the MPL). Kept free of worker
plumbing so it can be unit-tested in Node.

### `SpellCore` <sub>interface</sub>

```ts
interface SpellCore {
  /** Is the word spelled correctly (Hunspell casing rules apply: "The" is fine)? */
  correct(word: string): boolean
  /** Replacement suggestions, best first, at most `limit`. */
  suggest(word: string, limit: number): string[]
  /** Free the dictionary's memory. The core can't be used afterwards. */
  dispose(): void
}
```

A loaded dictionary that can check and suggest synchronously.

### `createSpellCore` <sub>function</sub>

```ts
async function createSpellCore(aff: string, dic: string): Promise<SpellCore>
```

Load a Hunspell dictionary.

- `aff`: Contents of the `.aff` (affix rules) file, declaring `SET UTF-8`.
- `dic`: Contents of the `.dic` (word list) file.

---

## src/features/spellcheck/engine/ownDictionaries.ts

[Source](../src/features/spellcheck/engine/ownDictionaries.ts)

### `OwnDictionaryInfo` <sub>interface</sub>

```ts
interface OwnDictionaryInfo {
  /** From the file name, e.g. `de_DE_frami`; the book's language is `own:` and this. */
  id: string
  /** e.g. "German (Germany)". */
  name: string
  /** ISO time it was added. */
  addedAt: string
}
```

What's shown about an added dictionary.

### `OwnDictionaryFiles` <sub>interface</sub>

```ts
interface OwnDictionaryFiles {
  aff: string
  dic: string
}
```

An added dictionary's files, as text with `SET UTF-8`.

### `listOwnDictionaries` <sub>function</sub>

```ts
async function listOwnDictionaries(): Promise<OwnDictionaryInfo[]>
```

The added dictionaries, by name.

### `saveOwnDictionary` <sub>function</sub>

```ts
async function saveOwnDictionary(info: OwnDictionaryInfo, files: OwnDictionaryFiles): Promise<void>
```

Keep a dictionary (one with the same id is replaced).

### `readOwnDictionary` <sub>function</sub>

```ts
async function readOwnDictionary(id: string): Promise<OwnDictionaryFiles | null>
```

An added dictionary's files, or null if it isn't on this computer.

### `removeOwnDictionary` <sub>function</sub>

```ts
async function removeOwnDictionary(id: string): Promise<void>
```

Remove an added dictionary from this computer.

---

## src/features/spellcheck/engine/spell.worker.ts

[Source](../src/features/spellcheck/engine/spell.worker.ts)

Web Worker that owns the dictionaries, each loaded the first time it's
asked for: the ones that come with Inkwell (fetched from the app's own
files) and the ones the writer added (read from IndexedDB). Loading a
dictionary and computing suggestions are both too slow for the UI thread.

The page sends SpellRequest messages; the worker answers each with a
SpellResponse carrying the same id. Requests that arrive before the
dictionary has loaded wait for it.

---

## src/features/spellcheck/engine/types.ts

[Source](../src/features/spellcheck/engine/types.ts)

### `SpellChecker` <sub>interface</sub>

```ts
interface SpellChecker {
  /**
   * Which of `words` are misspelled. Words should already be normalized
   * (see `normalizeWord`).
   * @param lang - The dictionary (default American English).
   */
  check(words: string[], lang?: SpellLanguage): Promise<string[]>
  /** Up to `limit` replacement suggestions for one word, best first. */
  suggest(word: string, limit?: number, lang?: SpellLanguage): Promise<string[]>
  /** Unload a dictionary (one the writer removed or replaced), so it's read again if asked for. */
  forget(lang: SpellLanguage): Promise<void>
}
```

The spellchecking engine contract. The editor and menus only talk to this
interface, so the engine can move (Web Worker today, possibly a Rust command
later) without touching them.

### `BuiltinLanguage` <sub>type</sub>

```ts
type BuiltinLanguage = 'en-US' | 'en-GB' | 'es' | 'fr' | 'pt-BR' | 'pt-PT' | 'nl' | 'sv' | 'da' | 'pl' | 'ca' | 'ru'
```

The dictionaries that come with Inkwell.

### `SpellLanguage` <sub>type</sub>

```ts
type SpellLanguage = BuiltinLanguage | `own:${string}`
```

A dictionary: one that comes with Inkwell, or one the writer added (`own:` and its id).

### `SpellRequest` <sub>type</sub>

```ts
type SpellRequest =
  | { id: number; type: 'check'; words: string[]; lang: SpellLanguage }
  | { id: number; type: 'suggest'; word: string; limit: number; lang: SpellLanguage }
  | { id: number; type: 'forget'; lang: SpellLanguage }
```

Messages the page sends to the spell worker.

### `SpellResponse` <sub>type</sub>

```ts
type SpellResponse =
  | { id: number; ok: true; result: string[] }
  | { id: number; ok: false; error: string }
```

Messages the spell worker sends back.

---

## src/features/spellcheck/engine/workerChecker.ts

[Source](../src/features/spellcheck/engine/workerChecker.ts)

### `createWorkerChecker` <sub>function</sub>

```ts
function createWorkerChecker(): SpellChecker
```

SpellChecker backed by spell.worker.ts. The worker (and the dictionary
download) starts on the first request, not at app start.

### `spellChecker` <sub>const</sub>

```ts
const spellChecker: SpellChecker = createWorkerChecker()
```

The app's shared checker. One worker serves every chapter.

---

## src/features/spellcheck/languages.ts

[Source](../src/features/spellcheck/languages.ts)

The languages a book can be spellchecked in: the dictionaries that come
with Inkwell, and any the writer adds (`own:` and the dictionary's id).
English has two dictionaries, picked by the house style's spelling.

### `BuiltinDictionary` <sub>interface</sub>

```ts
interface BuiltinDictionary {
  code: BuiltinLanguage
  /** In English, e.g. "Portuguese (Brazil)". */
  name: string
  /** What it's called in its own language, e.g. "português do Brasil". */
  native: string
  /** Where the word list comes from, and its license. */
  credit: string
}
```

A dictionary that comes with Inkwell.

### `BUILTIN_DICTIONARIES` <sub>const</sub>

```ts
const BUILTIN_DICTIONARIES: readonly BuiltinDictionary[]
```

The dictionaries that come with Inkwell, English first.

### `isBuiltin` <sub>function</sub>

```ts
const isBuiltin = (code: string): code is BuiltinLanguage => …
```

Whether `code` is a dictionary that comes with Inkwell.

### `isEnglish` <sub>function</sub>

```ts
const isEnglish = (lang: SpellLanguage) => …
```

Whether a language is English (either spelling).

### `localeOf` <sub>function</sub>

```ts
function localeOf(id: string): string | null
```

The locale an added dictionary's id begins with: `de_DE_frami` → `de-DE`,
`eo` → `eo`; null if it doesn't look like one (`my_words` isn't Burmese).

### `ownDictionaryName` <sub>function</sub>

```ts
function ownDictionaryName(id: string): string
```

An added dictionary's name from its id: `de_DE_frami` → "German (Germany)"; the id itself if it names no language.

### `languageName` <sub>function</sub>

```ts
function languageName(lang: SpellLanguage): string
```

A language's name, e.g. "French" or (for an added dictionary) "German (Germany)".

---

## src/features/spellcheck/menuContributions.ts

[Source](../src/features/spellcheck/menuContributions.ts)

Spelling fixes at the top of the manuscript's right-click menu, shown when
the pointer is on a squiggled word. Imported once by the app shell.

---

## src/features/spellcheck/spellStore.ts

[Source](../src/features/spellcheck/spellStore.ts)

### `useSpellStore` <sub>const</sub>

```ts
const useSpellStore
```

Spellcheck settings, personal dictionary and session ignore list.

### `extraWords` <sub>function</sub>

```ts
function extraWords(project: Project = useProjectStore.getState().project): Set<string>
```

Lower-cased words from the codex, project dictionary, personal dictionary and ignore list.

### `isExtraWord` <sub>function</sub>

```ts
function isExtraWord(word: string): boolean
```

Is `word` accepted by one of the extra lists (regardless of the dictionary)?

---

## src/features/spellcheck/spellcheckExtension.ts

[Source](../src/features/spellcheck/spellcheckExtension.ts)

TipTap extension: spellcheck as you type, drawn as themed squiggles.

How it works:
  1. After a short pause in typing, every paragraph is split into words
     (cheap: a few thousand words take about a millisecond).
  2. Words not yet in the shared result cache are sent to the spell worker
     in one batch, with the book's dictionary (its language, and for English
     American or British spelling, from its house style). Answers are cached
     per dictionary for the whole session, so each distinct word is checked
     once; an added dictionary's are dropped when the writer adds or removes one.
  3. Misspelled words that aren't on an extra list (codex, project/personal
     dictionary, ignored) become inline decorations with class `spell-error`.
     Between checks, decorations are mapped through edits so they follow the text.

The word being typed is never flagged until the cursor leaves it.

### `SpellDecorationSpec` <sub>interface</sub>

```ts
interface SpellDecorationSpec {
  word: string
}
```

What a squiggle remembers about its word (read by the right-click menu).

### `spellcheckKey` <sub>const</sub>

```ts
const spellcheckKey = new PluginKey<DecorationSet>('spellcheck')
```

Plugin key, for reading the current squiggles from outside the plugin.

### `Spellcheck` <sub>const</sub>

```ts
const Spellcheck
```

The extension. Add it to the editor's `extensions`.

### `misspellingAt` <sub>function</sub>

```ts
function misspellingAt(state: EditorState, pos: number): { word: string; from: number; to: number } | null
```

The squiggle under document position `pos`, if any.

- **Returns:** The flagged word and its range, for the right-click menu.

---

## src/features/spellcheck/tokenize.ts

[Source](../src/features/spellcheck/tokenize.ts)

### `WordToken` <sub>interface</sub>

```ts
interface WordToken {
  /** The word as written, e.g. `Mira’s`. */
  word: string
  /** Start offset in the source text. */
  from: number
  /** End offset (exclusive). */
  to: number
}
```

A word and where it sits in the text it came from.

### `tokenize` <sub>function</sub>

```ts
function tokenize(text: string): WordToken[]
```

Every word in `text`, in order.

### `shouldCheck` <sub>function</sub>

```ts
function shouldCheck(word: string): boolean
```

Should this word be spellchecked at all? Skips single letters, ALL-CAPS
(acronyms, shouting) and words with capitals inside (iPhone, McAllister-style
coinages, which dictionaries handle badly).

### `normalizeWord` <sub>function</sub>

```ts
function normalizeWord(word: string): string
```

The form used for dictionary lookups and caches: curly apostrophes (from
smart typography) become straight ones, which is what Hunspell dictionaries use.

### `matchCase` <sub>function</sub>

```ts
function matchCase(original: string, suggestion: string): string
```

Adapt a suggestion to the original's capitalization: "Teh" -> "The",
"TEH" -> "THE". Suggestions that already carry capitals (names) are kept.

---

## src/features/split/ChapterPlan.tsx

[Source](../src/features/split/ChapterPlan.tsx)

### `ChapterPlan` <sub>component</sub>

```ts
function ChapterPlan({ chapterId }: { chapterId: Id })
```

The open chapter's notes beside the page: its scenes and their summaries
(click one to go to it), what the plot grid plans for it, and the canvas notes linked to it, to read and
edit while writing. A note added here is linked to the chapter and shows on
the canvas too.

---

## src/features/split/ChapterReader.tsx

[Source](../src/features/split/ChapterReader.tsx)

### `ChapterReader` <sub>component</sub>

```ts
function ChapterReader({ chapterId }: { chapterId: Id })
```

A chapter to read beside the one being written: its text as on the page,
read-only (select and copy freely), with its notes under it. Mount with
`key={chapterId}`.

---

## src/features/split/SplitPane.tsx

[Source](../src/features/split/SplitPane.tsx)

### `SplitPane` <sub>component</sub>

```ts
function SplitPane({ chapterId }: { chapterId: Id })
```

The pane beside the page in split view: another chapter to read, or the
open chapter's notes. Its header picks which; the divider beside it
resizes it (drag, or the arrow keys). Where the writing view is narrow it
sits under the page instead (split.css).

---

## src/features/split/split.ts

[Source](../src/features/split/split.ts)

Split view's pure parts: which chapter to show beside the one being
written, and the canvas notes that belong to a chapter (linked to it on the
canvas), with a way to add one.

### `SplitSide` <sub>type</sub>

```ts
type SplitSide = { kind: 'chapter'; chapterId: Id } | { kind: 'notes' }
```

What the pane beside the page shows: another chapter, or the open chapter's notes.

### `besideChapter` <sub>function</sub>

```ts
function besideChapter(order: readonly Id[], activeId: Id | null): Id | null
```

The chapter to show beside `activeId` at first: the next one, else the one before; null with no other chapter.

### `chapterCanvasNotes` <sub>function</sub>

```ts
function chapterCanvasNotes(project: Pick<Project, 'notes' | 'relationships'>, chapterId: Id): CanvasNote[]
```

Every canvas note linked to a chapter, empty ones too, in the order they were linked.

### `addChapterNote` <sub>function</sub>

```ts
function addChapterNote(project: Project, chapterId: Id): { project: Project; noteId: Id }
```

The project with a new, empty canvas note linked to a chapter (the canvas
places it near the chapter's card the next time it's shown).
- **Returns:** the project and the note's id.

---

## src/features/split/splitStore.ts

[Source](../src/features/split/splitStore.ts)

### `SPLIT_MIN` <sub>const</sub>

```ts
const SPLIT_MIN = 0.25
```

The pane's share of the width: within these, dragged by the divider.

### `SPLIT_MAX` <sub>const</sub>

```ts
const SPLIT_MAX = 0.6
```

The pane's widest share.

### `useSplitStore` <sub>const</sub>

```ts
const useSplitStore
```

Split view: what the pane beside the page shows. Kept for the session
(not saved): a split is a way of working, not part of the book.

---

## src/features/stats/PacingSection.tsx

[Source](../src/features/stats/PacingSection.tsx)

### `PacingSection` <sub>component</sub>

```ts
function PacingSection({ project, onOpen }: { project: Project; onOpen: (chapterId: Id) => void })
```

Pacing, in the stats dialog: how long each chapter runs, split into its
scenes, and who appears in which chapter. Click a chapter to open it.

---

## src/features/stats/StatsDialog.tsx

[Source](../src/features/stats/StatsDialog.tsx)

### `StatsDialog` <sub>component</sub>

```ts
function StatsDialog()
```

Writing stats and goals for the open project.

---

## src/features/stats/pacing.ts

[Source](../src/features/stats/pacing.ts)

Pacing: how long each chapter runs (and its scenes), and who appears where
across the book. Pure, for the Pacing section of the stats dialog.

### `ChapterLength` <sub>interface</sub>

```ts
interface ChapterLength {
  chapterId: Id
  /** Its place in the manuscript, from 1. */
  number: number
  title: string
  words: number
  /**
   * Words in each scene, in order, scaled so they add up to `words` (scene
   * counts and the chapter's own count are made slightly differently).
   * A chapter without breaks is one scene.
   */
  scenes: number[]
}
```

One chapter's length.

### `Lengths` <sub>interface</sub>

```ts
interface Lengths {
  chapters: ChapterLength[]
  /** Average words per chapter (0 with none). */
  average: number
  longest: number
}
```

Chapter lengths in manuscript order, and their average.

### `chapterLengths` <sub>function</sub>

```ts
function chapterLengths(project: Pick<Project, 'chapterOrder' | 'chapters'>): Lengths
```

Every chapter's length, with its scenes.

### `CastRow` <sub>interface</sub>

```ts
interface CastRow {
  entryId: Id
  name: string
  /** Mentions in each chapter, in manuscript order (0 where absent). */
  counts: number[]
  /** Chapters they appear in. */
  chapters: number
  /** The most chapters in a row they're absent between their first and last appearance. */
  longestAway: number
}
```

One character's presence through the book.

### `CAST_ROWS` <sub>const</sub>

```ts
const CAST_ROWS = 8
```

Characters shown at most, the most widespread first.

### `castByChapter` <sub>function</sub>

```ts
function castByChapter(project: Pick<Project, 'chapterOrder' | 'chapters' | 'codex'>, apps: Appearances, limit = CAST_ROWS): CastRow[]
```

Who appears where: the characters in the most chapters (then the most
mentioned), each with their mentions per chapter.

### `presenceStep` <sub>function</sub>

```ts
function presenceStep(mentions: number): 0 | 1 | 2 | 3 | 4
```

How strongly to shade a cell, from its mention count: 0 (absent) to 4.
Steps rather than a straight scale, so one chatty chapter doesn't wash out
the rest.

---

## src/features/stats/skyFromWriting.ts

[Source](../src/features/stats/skyFromWriting.ts)

Turns the real sky and today's writing into the sky the app shows: the moon
is always tonight's real moon (title-bar sigil, Moonfield), and the stars
fill in as you write toward your daily goal (or toward 1,000 words without
one). Imported once by the app shell.

### `skyFor` <sub>function</sub>

```ts
function skyFor(project: Project, now: Date): { phase: number; fill: number; caption: string }
```

The sky for a project at a moment (exported for tests).

---

## src/features/stats/stats.ts

[Source](../src/features/stats/stats.ts)

Writing statistics, as pure functions over a project and its writing log.
Dates are local calendar days written `YYYY-MM-DD`, because "today" means
the writer's today, not UTC's.

### `localDay` <sub>function</sub>

```ts
function localDay(date: Date = new Date()): string
```

The local calendar day of `date` as `YYYY-MM-DD`.

### `parseDay` <sub>function</sub>

```ts
function parseDay(day: string): Date | null
```

Parse a `YYYY-MM-DD` day as local midnight, or null if it isn't a real date.

### `addDays` <sub>function</sub>

```ts
function addDays(day: string, n: number): string
```

The day `n` days after `day` (negative for before).

### `daysBetween` <sub>function</sub>

```ts
function daysBetween(from: string, to: string): number
```

Whole days from `from` to `to` (positive when `to` is later).

### `manuscriptWords` <sub>function</sub>

```ts
function manuscriptWords(project: Project): number
```

Total words in the manuscript (every chapter).

### `wordsWritten` <sub>function</sub>

```ts
function wordsWritten(before: Project, after: Project): number
```

Net words written between two versions of a project. Only chapters present
in both count, so deleting a chapter isn't "writing" minus 3,000 words, and a
new chapter starts at zero anyway.

### `DayWords` <sub>interface</sub>

```ts
interface DayWords {
  day: string
  words: number
}
```

One day of the writing log, for charts.

### `recentDays` <sub>function</sub>

```ts
function recentDays(log: Record<string, number> | undefined, today: string, count: number): DayWords[]
```

The last `count` days ending with `today`, oldest first, with 0 for days not in the log.

### `streak` <sub>function</sub>

```ts
function streak(log: Record<string, number> | undefined, today: string, dailyGoal?: number): number
```

Consecutive days with writing, ending today, or yesterday if nothing is
written yet today (the streak isn't broken until the day is over).
A day counts when it reaches the daily goal, or has any words if there's no goal.

### `GoalProgress` <sub>interface</sub>

```ts
interface GoalProgress {
  /** 0..1, capped. */
  fraction: number
  remaining: number
  /** Days left including today, if there's a deadline that hasn't passed. */
  daysLeft?: number
  /** Words per day needed from today to finish on the deadline. */
  pace?: number
  /** The deadline is before today. */
  overdue: boolean
}
```

Progress toward the project goal and the pace needed to meet the deadline.

### `goalProgress` <sub>function</sub>

```ts
function goalProgress(goals: WritingGoals | undefined, total: number, today: string): GoalProgress | null
```

How far the manuscript is toward `goals.projectWords`.
- **Returns:** null when there's no project word goal.

### `byStatus` <sub>function</sub>

```ts
function byStatus(project: Project): { status: ChapterStatus; chapters: number; words: number }[]
```

Chapters and words per status, in workflow order.

---

## src/features/stats/statsStore.ts

[Source](../src/features/stats/statsStore.ts)

### `useStatsStore` <sub>const</sub>

```ts
const useStatsStore
```

Session word count and the stats dialog. The per-day log itself lives in
the project (`Project.writingLog`); the subscription below fills it.

---

## src/features/structure/StructurePanel.tsx

[Source](../src/features/structure/StructurePanel.tsx)

### `StructurePanel` <sub>component</sub>

```ts
function StructurePanel()
```

The structure beside the outline, when one is turned on (Story menu): each
beat with where it usually falls, the chapter placed on it and where that
lands. The companion can suggest placements; each is only placed when the
writer says so.

### `BeatTags` <sub>component</sub>

```ts
function BeatTags({ chapterId }: { chapterId: Id })
```

The beats a chapter is placed on, as small tags under its synopsis in the outline.

---

## src/features/structure/StructuresDialog.tsx

[Source](../src/features/structure/StructuresDialog.tsx)

### `StructuresDialog` <sub>component</sub>

```ts
function StructuresDialog()
```

Story structures: choose one to show beside the outline, or make and edit your own.

---

## src/features/structure/builtins.ts

[Source](../src/features/structure/builtins.ts)

### `STRUCTURES` <sub>const</sub>

```ts
const STRUCTURES: readonly Structure[]
```

The structures Inkwell comes with, in the order they're offered: the
general shapes first, then those for one kind of story. Beat ids are saved
in projects (which chapter is on which beat), so they never change.

---

## src/features/structure/ownStructures.ts

[Source](../src/features/structure/ownStructures.ts)

The writer's own story structures: made from nothing or from a copy of
another, and kept with the book (`Project.structure.own`). A copy can also
be kept on this computer for other books (structureStore.ts). Beats stay in
the order they fall in the book, so moving one means changing its place.
Pure.

### `isOwnStructure` <sub>function</sub>

```ts
function isOwnStructure(id: StructureId): id is OwnStructureId
```

Whether a structure is one of the writer's own.

### `newStructure` <sub>function</sub>

```ts
const newStructure = (name: string): OwnStructure => …
```

A new structure with no beats yet.

### `addStructure` <sub>function</sub>

```ts
function addStructure(project: Project, structure: OwnStructure): Project
```

Add a structure to the book (or put this version in place of the one with its id) and show it beside the outline.

### `copyStructure` <sub>function</sub>

```ts
function copyStructure(project: Project, from: Structure): { project: Project; id: OwnStructureId }
```

Add a copy of a structure to the book, to change freely, and show it.
Chapters placed on the original's beats are placed on the copy's too; the
original keeps its own.

### `removeStructure` <sub>function</sub>

```ts
function removeStructure(project: Project, id: OwnStructureId): Project
```

Remove one of the writer's own structures, and what was placed on it.

### `renameStructure` <sub>function</sub>

```ts
const renameStructure = (project: Project, id: OwnStructureId, name: string) => …
```

Rename one of the writer's own structures.

### `nextBeatAt` <sub>function</sub>

```ts
function nextBeatAt(beats: readonly StoryBeat[]): number
```

Where a new beat goes: a tenth of the book after the last, or in the widest gap once the end is reached.

### `addBeat` <sub>function</sub>

```ts
const addBeat = (project: Project, id: OwnStructureId) => …
```

Add an empty beat to a structure.

### `editBeat` <sub>function</sub>

```ts
const editBeat = (project: Project, id: OwnStructureId, beatId: string, patch: Partial<Omit<StoryBeat, 'id'>>) => …
```

Change a beat; one given a new place moves to it.

### `removeBeat` <sub>function</sub>

```ts
const removeBeat = (project: Project, id: OwnStructureId, beatId: string) => …
```

Remove a beat, and its chapter from it.

### `parseShare` <sub>function</sub>

```ts
function parseShare(text: string): number | null
```

A share of the book from what was typed ("25", "25%", "12,5"), kept between 0 and 1; null if it isn't a number.

### `readStructures` <sub>function</sub>

```ts
function readStructures(data: unknown): OwnStructure[]
```

Structures read back from this computer; anything that isn't one is left out.

### `sameStructure` <sub>function</sub>

```ts
const sameStructure = (a: OwnStructure, b: OwnStructure) => …
```

Whether two versions of a structure say the same thing.

---

## src/features/structure/structureStore.ts

[Source](../src/features/structure/structureStore.ts)

### `useStructureStore` <sub>const</sub>

```ts
const useStructureStore
```

The story structures dialog, and the writer's structures kept for every book.

---

## src/features/structure/structures.ts

[Source](../src/features/structure/structures.ts)

Story structures shown beside the outline: the ones Inkwell comes with
(builtins.ts) and the writer's own (ownStructures.ts). Each is a list of
beats with where they usually fall; the writer places chapters on them. The
pure parts: finding structures, placing chapters, and where each placed
chapter actually lands in the book.

### `Structure` <sub>interface</sub>

```ts
interface Structure {
  id: StructureId
  name: string
  /** What it's good for, in a line (the ones Inkwell comes with). */
  about?: string
  beats: readonly StoryBeat[]
}
```

A story structure.

### `structuresOf` <sub>function</sub>

```ts
function structuresOf(project: Pick<Project, 'structure'>): readonly Structure[]
```

Every structure a book can show: its own first, then the ones Inkwell comes with.

### `activeStructure` <sub>function</sub>

```ts
function activeStructure(project: Pick<Project, 'structure'>): Structure | undefined
```

The structure shown beside the outline, if one is turned on.

### `setStructure` <sub>function</sub>

```ts
function setStructure(project: Project, template: StructureId | undefined): Project
```

Show a structure beside the outline, or none. Placements are kept either way.

### `placeBeat` <sub>function</sub>

```ts
function placeBeat(project: Project, beatId: string, chapterId: Id | undefined): Project
```

Place a chapter on a beat, or take the beat's chapter off it (`undefined`).

### `beatsOn` <sub>function</sub>

```ts
function beatsOn(project: Pick<Project, 'structure'>, chapterId: Id): StoryBeat[]
```

The beats of the shown structure that a chapter is placed on, in story order.

### `chapterPositions` <sub>function</sub>

```ts
function chapterPositions(project: Pick<Project, 'chapterOrder' | 'chapters'>): Record<Id, number>
```

Where each chapter falls in the book, as a share of it (0 to 1): its middle,
by words. With no words written yet, by its place in the order instead.

### `DRIFT` <sub>const</sub>

```ts
const DRIFT = 0.15
```

How far from its usual place a beat can land before it's called early or late.

### `BeatPlacement` <sub>interface</sub>

```ts
interface BeatPlacement {
  beat: StoryBeat
  chapterId?: Id
  /** Where the chapter falls in the book (0 to 1). */
  lands?: number
  /** Well before or after where the beat usually falls. */
  drift?: 'early' | 'late'
}
```

A beat of the shown structure, with its chapter (if placed) and where that lands.

### `beatPlacements` <sub>function</sub>

```ts
function beatPlacements(project: Project): BeatPlacement[]
```

The shown structure's beats, each with its chapter and where it lands. Chapters since deleted count as unplaced.

### `beatName` <sub>function</sub>

```ts
const beatName = (beat: Pick<StoryBeat, 'name'>) => …
```

A beat's name for a list.

### `percent` <sub>function</sub>

```ts
const percent = (share: number) => …
```

"25%", for a share of the book.

---

## src/features/structure/suggestBeats.ts

[Source](../src/features/structure/suggestBeats.ts)

The companion suggesting which chapter hits which beat: the prompt (chapter
titles, synopses and scene summaries, never the prose) and reading the
reply. Suggestions are only offered; the writer places each one.

### `BeatSuggestion` <sub>interface</sub>

```ts
interface BeatSuggestion {
  beatId: string
  chapterId: Id
  why: string
}
```

One suggestion: a chapter for a beat, and why.

### `beatMessages` <sub>function</sub>

```ts
function beatMessages(project: Project, structure: Structure): ChatMessage[]
```

The messages asking which chapter hits each beat of `structure`.

### `parseBeatSuggestions` <sub>function</sub>

```ts
function parseBeatSuggestions(reply: string, project: Project, structure: Structure): BeatSuggestion[]
```

Read the model's reply: one suggestion per beat of `structure` (the first
given), for chapters that exist. Throws when the reply isn't JSON.

---

## src/features/style/HouseStyleDialog.tsx

[Source](../src/features/style/HouseStyleDialog.tsx)

### `HouseStyleDialog` <sub>component</sub>

```ts
function HouseStyleDialog()
```

The book's house style: spelling, the Oxford comma and preferred spellings.

---

## src/features/style/houseStyle.ts

[Source](../src/features/style/houseStyle.ts)

A book's house style: its language (and for English, American or British
spelling), the Oxford comma, and preferred spellings ("grey", not "gray").
Kept in the project, so it goes wherever the book goes. Language and
spelling pick the spellchecker's dictionary; the rules are given to
proofreading and the companion (`styleRules`); word watch marks the
spellings to avoid.

### `spellLanguage` <sub>function</sub>

```ts
const spellLanguage = (project: Pick<Project, 'houseStyle'>): SpellLanguage => …
```

The spellchecker's dictionary for a book.

### `cleanPreference` <sub>function</sub>

```ts
function cleanPreference(use: string, not: string[]): PreferredSpelling | null
```

Tidy one preferred spelling: trimmed, the avoided forms without blanks, repeats or the one to use.

### `splitSpellings` <sub>function</sub>

```ts
const splitSpellings = (text: string) => …
```

"gray, grey-ish" or "gray; grey-ish" as a list of spellings.

### `setHouseStyle` <sub>function</sub>

```ts
function setHouseStyle(project: Project, patch: Partial<HouseStyle>): Project
```

The project with its house style changed; a style with nothing set is removed.

### `addPreference` <sub>function</sub>

```ts
function addPreference(project: Project, use: string, not: string[]): Project
```

The project with a preferred spelling added (or, for a spelling already preferred, its avoided forms joined).

### `removePreference` <sub>function</sub>

```ts
function removePreference(project: Project, use: string): Project
```

The project without one preferred spelling.

### `styleRules` <sub>function</sub>

```ts
function styleRules(style: HouseStyle | undefined): string[]
```

The house style as instructions for a model, one rule a line; none when nothing is set.

---

## src/features/style/houseStyleStore.ts

[Source](../src/features/style/houseStyleStore.ts)

### `useHouseStyleStore` <sub>const</sub>

```ts
const useHouseStyleStore
```

Whether the house style dialog is open.

---

## src/features/synopsis/SynopsisDialog.tsx

[Source](../src/features/synopsis/SynopsisDialog.tsx)

### `SynopsisDialog` <sub>component</sub>

```ts
function SynopsisDialog()
```

Story → Revise → Synopsis…: the book on one page, at length, and as a blurb, gathered from its chapters and then the writer's to edit.

---

## src/features/synopsis/askSynopsis.ts

[Source](../src/features/synopsis/askSynopsis.ts)

What the companion is asked for a synopsis: a missing chapter synopsis or
scene summary (from its prose, read in parts when it's longer than the
model can take in), and a gathered text brought to its length. Both only
make a suggestion; the writer keeps it or doesn't.

### `inPieces` <sub>function</sub>

```ts
function inPieces(text: string, max: number, joiner = '\n'): string[]
```

Split text on line ends into pieces of at most `max` characters (a longer line is cut).

### `gapPieces` <sub>function</sub>

```ts
const gapPieces = (gap: Pick<Gap, 'text'>, window: number) => …
```

A gap's prose in pieces the model can take one at a time.

### `draftMessages` <sub>function</sub>

```ts
function draftMessages(gap: Pick<Gap, 'label' | 'sceneKey' | 'pov'>, piece: string, part: { n: number; of: number; soFar: string }, style?: HouseStyle): ChatMessage[]
```

Ask for one gap's text from a piece of its prose, carrying on from what the pieces before came to.

### `tightenPieces` <sub>function</sub>

```ts
const tightenPieces = (text: string, window: number) => …
```

The text in pieces short enough for their rewrites to fit in the model's replies, whole paragraphs together.

### `pieceGoal` <sub>function</sub>

```ts
function pieceGoal(kind: SynopsisKind, piece: string, whole: string): number
```

How many words to ask a piece for: its share of the length, never more than it has (a blurb may grow to its length).

### `tightenMessages` <sub>function</sub>

```ts
function tightenMessages(kind: SynopsisKind, title: string, piece: string, goal: number, part: { n: number; of: number }, style?: HouseStyle): ChatMessage[]
```

Ask for a piece of the text, tightened.

### `cleanReply` <sub>function</sub>

```ts
function cleanReply(reply: string): string
```

A reply as plain text: without its thinking, a label ("Synopsis:"), or quotes round the whole.

---

## src/features/synopsis/synopsis.ts

[Source](../src/features/synopsis/synopsis.ts)

The synopsis builder: chapter synopses and scene summaries gathered into a
one-page synopsis, a longer one and a start on a blurb, without a model.
What's kept is the writer's text (`Project.synopses`); gathering only ever
offers a new version. Pure.

### `SynopsisForm` <sub>interface</sub>

```ts
interface SynopsisForm {
  id: SynopsisKind
  name: string
  about: string
  /** About how many words it should come to. */
  words: number
}
```

One length of synopsis.

### `SYNOPSIS_FORMS` <sub>const</sub>

```ts
const SYNOPSIS_FORMS: readonly SynopsisForm[]
```

The three lengths, in the order they're shown.

### `synopsisForm` <sub>function</sub>

```ts
const synopsisForm = (id: SynopsisKind): SynopsisForm => …
```

One length by id.

### `setSynopsis` <sub>function</sub>

```ts
function setSynopsis(project: Project, kind: SynopsisKind, text: string): Project
```

Keep the text of one length; an empty one is removed.

### `chapterMaterial` <sub>function</sub>

```ts
function chapterMaterial(chapter: Chapter): string
```

What a chapter has to gather: its synopsis or its scene summaries, whichever says more ('' for neither).

### `gatherSynopsis` <sub>function</sub>

```ts
function gatherSynopsis(project: Project, kind: SynopsisKind): string
```

Gather one length from the chapters, in order:
- the longer one takes everything, a paragraph a chapter;
- the page takes every chapter's first sentence, then a sentence more from
  each in turn while they fit;
- the blurb takes sentences from the first quarter of the book only, so it
  can't give the ending away.

'' when no chapter has a synopsis or scene summaries.

### `Gap` <sub>interface</sub>

```ts
interface Gap {
  /** The chapter's id, with the scene's key after it for a scene. */
  key: string
  chapterId: Id
  sceneKey?: string
  /** "3 · The Glass Marsh", and ", scene 2" for a scene. */
  label: string
  /** Its prose, for the companion to read. '' when nothing's written yet. */
  text: string
  /** Whose eyes it's seen through, so an "I" has a name. */
  pov?: string
}
```

Something a synopsis is missing: a chapter with nothing to gather, or a scene without its summary.

### `chapterGaps` <sub>function</sub>

```ts
function chapterGaps(project: Project): Gap[]
```

Chapters with neither a synopsis nor scene summaries, in order.

### `sceneGaps` <sub>function</sub>

```ts
function sceneGaps(project: Project): Gap[]
```

Written scenes without a summary, in chapters with more than one scene.

### `fillGaps` <sub>function</sub>

```ts
function fillGaps(project: Project, filled: { gap: Pick<Gap, 'chapterId' | 'sceneKey'>; text: string }[]): Project
```

Fill gaps with the texts kept for them: chapters' synopses and scenes' summaries.

---

## src/features/synopsis/synopsisDocx.ts

[Source](../src/features/synopsis/synopsisDocx.ts)

### `synopsisDocx` <sub>function</sub>

```ts
async function synopsisDocx(book: { title: string; author: string }, name: string, text: string, options: DocxOptions): Promise<Uint8Array>
```

A synopsis as a Word document: the book's title, whose it is, then the
text, starting on the first page. Page size, font and spacing are those
last used to export the book.

---

## src/features/synopsis/synopsisStore.ts

[Source](../src/features/synopsis/synopsisStore.ts)

### `Proposal` <sub>interface</sub>

```ts
interface Proposal {
  from: 'gathered' | 'companion'
  text: string
}
```

A new version of one length, waiting for the writer to keep it.

### `useSynopsisStore` <sub>const</sub>

```ts
const useSynopsisStore
```

The synopsis window: its drafts and proposals, and the companion's work on them. Closing it stops that work but keeps what's there until another book is opened.

---

## src/features/tabs/ChapterTabs.tsx

[Source](../src/features/tabs/ChapterTabs.tsx)

### `ChapterTabs` <sub>component</sub>

```ts
function ChapterTabs()
```

The chapter tabs over the writing page: the chapters opened this session.
Click one to go back to it; × or a middle click closes it, and the
right-click menu closes others. Shown once two chapters have been opened,
unless turned off in Settings → Writing. Arrow keys move along the strip,
Delete closes the focused tab.

---

## src/features/tabs/tabs.ts

[Source](../src/features/tabs/tabs.ts)

Chapter tabs, worked out without React or stores: which chapters have a
tab, in what order, and which one comes next. A chapter gets a tab when
it's opened; the strip keeps at most `MAX_TABS`, dropping the one used
longest ago.

### `MAX_TABS` <sub>const</sub>

```ts
const MAX_TABS = 8
```

The most tabs the strip keeps.

### `TabsState` <sub>interface</sub>

```ts
interface TabsState {
  tabs: Id[]
  recent: Id[]
}
```

The open tabs, in strip order, and the same chapters from most to least recently used.

### `NO_TABS` <sub>const</sub>

```ts
const NO_TABS: TabsState = { tabs: [], recent: [] }
```

No tabs.

### `openTab` <sub>function</sub>

```ts
function openTab(state: TabsState, id: Id, from: Id | null, max = MAX_TABS): TabsState
```

The tabs after opening `id`. A new tab goes right after the one that was
active (`from`), or at the end. Past `max`, the least recently used tab
other than the new one is dropped.

### `closeTabs` <sub>function</sub>

```ts
function closeTabs(state: TabsState, ids: Id[], active: Id | null): TabsState & { show: Id | null }
```

The tabs after closing `ids`, and the chapter to show if the active one
was among them: the nearest tab to its right, else to its left (null when
nothing is left, or the active tab stays).

### `stepTab` <sub>function</sub>

```ts
function stepTab(tabs: Id[], active: Id | null, step: number): Id | null
```

The tab `step` places from `active`, wrapping round the ends; null with fewer than two tabs.

### `keepExisting` <sub>function</sub>

```ts
function keepExisting(state: TabsState, exists: (id: Id) => boolean): TabsState
```

Only the tabs whose chapters still exist.

---

## src/features/tabs/tabsStore.ts

[Source](../src/features/tabs/tabsStore.ts)

### `useTabsStore` <sub>const</sub>

```ts
const useTabsStore
```

The chapter tabs over the writing page: every chapter opened this session,
until closed (see tabs.ts). Session only, never saved; a different project
starts with none. The open chapter always has a tab.

---

## src/features/thesaurus/ThesaurusDialog.tsx

[Source](../src/features/thesaurus/ThesaurusDialog.tsx)

### `ThesaurusDialog` <sub>component</sub>

```ts
function ThesaurusDialog()
```

The thesaurus, when open.

---

## src/features/thesaurus/askWord.ts

[Source](../src/features/thesaurus/askWord.ts)

Asking the companion which word fits: she chooses only from the
thesaurus's own words for it, for the sentence, whoever is speaking and the
book's house style. The pure parts: the prompt and reading the reply.

### `WordPlace` <sub>interface</sub>

```ts
interface WordPlace {
  before: string
  word: string
  after: string
  /** Who's speaking, when it's in dialogue. */
  speaker?: { name: string; about: string }
  /** The house style, one rule a line. */
  style: string[]
}
```

What the companion is told about the word's place in the book.

### `WordPick` <sub>interface</sub>

```ts
interface WordPick {
  text: string
  why: string
  /** She'd leave the word that's there. */
  keep: boolean
}
```

One word she'd use, and why.

### `PICKS_MAX` <sub>const</sub>

```ts
const PICKS_MAX = 3
```

Most picks shown.

### `askWordMessages` <sub>function</sub>

```ts
function askWordMessages(place: WordPlace, senses: Sense[]): ChatMessage[]
```

The messages asking which of the listed words fits.

### `parseWordPicks` <sub>function</sub>

```ts
function parseWordPicks(reply: string, word: string, senses: Sense[]): WordPick[]
```

Read the reply, keeping only words the thesaurus listed (or the one that's
there): she picks, she doesn't invent.
@throws if no JSON can be found at all.

---

## src/features/thesaurus/data.ts

[Source](../src/features/thesaurus/data.ts)

The offline thesaurus's data: Open English WordNet, cut down by
scripts/thesaurus.py to one packed file that comes with Inkwell. Read the
first time a word is looked up, then kept.

Unpacked, it's four parts split by a line of `===`:
1. The licence, which has to travel with the data.
2. Meanings, one per line and numbered from 0. Tab-separated: part of
   speech (n, v, a, r); the definition; its words (`;` between, `~` after
   an American spelling, `^` after a British one); the numbers of meanings
   close to it; of broader ones; and its opposites, as words.
3. Words: each with the numbers of its meanings, commonest first.
4. Irregular forms: word, part of speech, forms.

### `PartOfSpeech` <sub>type</sub>

```ts
type PartOfSpeech = 'n' | 'v' | 'a' | 'r'
```

Noun, verb, adjective or adverb.

### `WordData` <sub>interface</sub>

```ts
interface WordData {
  licence: string
  /** Each meaning's line. */
  meanings: string[]
  /** Word to its meanings' numbers, commonest first. */
  words: Map<string, number[]>
  /** "word|pos" to its irregular forms. */
  forms: Map<string, string[]>
  /** An irregular form to the words it may be a form of ("went" to go). */
  formOf: Map<string, { word: string; pos: PartOfSpeech }[]>
  /** Meanings that are kinds of this one ("stroll" of "walk"), or that name it as close. */
  narrower: Map<number, number[]>
  closeTo: Map<number, number[]>
}
```

The data, ready to look things up in. Meanings are read from their lines only as needed.

### `Meaning` <sub>interface</sub>

```ts
interface Meaning {
  pos: PartOfSpeech
  definition: string
  words: { word: string; spelling?: 'us' | 'uk' }[]
  close: number[]
  broader: number[]
  opposites: string[]
}
```

One meaning, read from its line.

### `meaningAt` <sub>function</sub>

```ts
function meaningAt(data: Pick<WordData, 'meanings'>, n: number): Meaning
```

Read one meaning.

### `readWordData` <sub>function</sub>

```ts
function readWordData(text: string): WordData
```

Index the unpacked text.

### `loadWordData` <sub>function</sub>

```ts
function loadWordData(): Promise<WordData>
```

The thesaurus's data, read once. Throws if the file can't be read (and tries again next time).

---

## src/features/thesaurus/menuContributions.ts

[Source](../src/features/thesaurus/menuContributions.ts)

"Other words for…" in the manuscript's right-click menu. Imported once by the app shell.

---

## src/features/thesaurus/spot.ts

[Source](../src/features/thesaurus/spot.ts)

The word being replaced: finding it on the page, how a new one fits in, and putting it there.

### `Spot` <sub>interface</sub>

```ts
interface Spot {
  from: number
  to: number
  word: string
  /** The sentence up to the word, and from it on. */
  before: string
  after: string
}
```

A word on the page, with the sentence round it.

### `spotAt` <sub>function</sub>

```ts
function spotAt(state: EditorState, pos: number = state.selection.head): Spot | null
```

The word at a position, or the selected word or phrase; null when there isn't one.

### `fitWord` <sub>function</sub>

```ts
function fitWord(spot: Pick<Spot, 'before' | 'word'>, text: string): { before: string; word: string }
```

How a new word goes in: with the old one's capitals and possessive, and "a"
or "an" before it put right if the old one had it right.

### `replaceSpot` <sub>function</sub>

```ts
function replaceSpot(state: EditorState, spot: Spot, text: string): Transaction | null
```

The change that puts a new word in, as one step; null if the word isn't there any more.

---

## src/features/thesaurus/thesaurus.ts

[Source](../src/features/thesaurus/thesaurus.ts)

Looking a word up: its meanings, and for each the words that could take its
place, in the form it has on the page.

### `Synonym` <sub>interface</sub>

```ts
interface Synonym {
  text: string
  word: string
}
```

One way of putting it: a word in the form the sentence needs, and as the thesaurus has it.

### `Sense` <sub>interface</sub>

```ts
interface Sense {
  key: string
  pos: PartOfSpeech
  definition: string
  /** Words with this very meaning. */
  same: Synonym[]
  /** Words near it. */
  close: Synonym[]
  /** Kinds of it, so more exact: stroll, for walk. */
  exact: Synonym[]
  /** Other kinds of the same thing (murmur, for whisper): not the same meaning, so only given when there's little else, and only for verbs (kinds of noun have less in common: ribs and shelves). */
  related: Synonym[]
  /** What it's a kind of. */
  broader: Synonym[]
  opposites: Synonym[]
}
```

A meaning of the word, with other words for it.

### `POS_NAME` <sub>const</sub>

```ts
const POS_NAME: Record<PartOfSpeech, string> = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb' }
```

What each part of speech is called.

### `LIST_MAX` <sub>const</sub>

```ts
const LIST_MAX = 60
```

Most words listed under one heading.

### `lookUp` <sub>function</sub>

```ts
function lookUp(data: WordData, onPage: string, around: { before?: string; after?: string } = {}, spelling: 'us' | 'uk' = 'us'): Sense[]
```

Every meaning a word on the page may have, with other words for it; empty
when the thesaurus doesn't know it.
- `around`: The text before and after it, for its form ("had walked") and likeliest meaning.
- `spelling`: The book's; words only spelled the other way are left out.

---

## src/features/thesaurus/thesaurusActions.ts

[Source](../src/features/thesaurus/thesaurusActions.ts)

Opening the thesaurus on a word of the open chapter.

### `bookIsEnglish` <sub>function</sub>

```ts
function bookIsEnglish(): boolean
```

Whether the book is in the one language the thesaurus knows.

### `showThesaurusFor` <sub>function</sub>

```ts
function showThesaurusFor(editor: Editor, spot: Spot): void
```

Open the thesaurus for a word on the page.

### `openThesaurus` <sub>function</sub>

```ts
function openThesaurus(): void
```

Open the thesaurus: for the word at the cursor when there's a page open, or empty to look one up.

---

## src/features/thesaurus/thesaurusStore.ts

[Source](../src/features/thesaurus/thesaurusStore.ts)

### `ThesaurusTarget` <sub>interface</sub>

```ts
interface ThesaurusTarget extends WordPlace {
  /** Put another word in its place. @returns false if it isn't there any more. */
  replace: (text: string) => boolean
}
```

The word on the page the thesaurus was opened for.

### `useThesaurusStore` <sub>const</sub>

```ts
const useThesaurusStore
```

Whether the thesaurus is open, and for which word on the page.

---

## src/features/thesaurus/wordForms.ts

[Source](../src/features/thesaurus/wordForms.ts)

Words in their forms: from the one on the page to the one in the thesaurus
("walked" to walk, past), and from a suggestion back to the form the
sentence needs (stroll to "strolled"). The data lists irregular forms;
the rest follow English's rules.

### `WordForm` <sub>type</sub>

```ts
type WordForm = 'base' | 'plural' | 's' | 'past' | 'participle' | 'ing' | 'more' | 'most'
```

How a word is inflected; `base` is as the thesaurus has it.

### `Reading` <sub>interface</sub>

```ts
interface Reading {
  word: string
  pos: PartOfSpeech
  form: WordForm
}
```

What a word on the page may be: a word in the thesaurus, and its form.

### `inflect` <sub>function</sub>

```ts
function inflect(data: Forms, word: string, pos: PartOfSpeech, form: WordForm, spelling: 'us' | 'uk' = 'us'): string
```

Put one word in a form; a phrase changes in its verb ("walk about", "walked
about") or its last word.
- `spelling`: The book's: American has "traveled" for "travelled".

### `readingsOf` <sub>function</sub>

```ts
function readingsOf(data: Forms & Pick<WordData, 'meanings'>, onPage: string, before = '', after = ''): Reading[]
```

What a word on the page may be, likeliest first: itself, or a form of other
words, each only if the thesaurus has it.
- `before`: The text just before it, to tell "walked" from "had walked", and "the walk" from "to walk".
- `after`: The text just after it.

### `vowelSound` <sub>function</sub>

```ts
function vowelSound(word: string): boolean
```

Whether a word is said with a vowel first, for "a" or "an".

---

## src/features/threads/ThreadChips.tsx

[Source](../src/features/threads/ThreadChips.tsx)

### `ThreadChips` <sub>component</sub>

```ts
function ThreadChips({ chapterId, sceneKey, compact }: { chapterId: Id; sceneKey?: string; compact?: boolean })
```

The plot threads on a chapter, or one scene of it: a colored chip each
(right-click to rename, recolor, take off or delete) and "+ Thread" to tag
it with another, or a new one.

---

## src/features/threads/threadActions.tsx

[Source](../src/features/threads/threadActions.tsx)

### `changeThreads` <sub>function</sub>

```ts
const changeThreads = (fn: (p: Project) => Project, label: string) => …
```

Change threads as one undo step.

### `threadColor` <sub>function</sub>

```ts
function threadColor(thread: Pick<PlotThread, 'color'>): string
```

The CSS color for a thread (its region tint's token).

### `newThread` <sub>function</sub>

```ts
async function newThread(onto?: { chapterId: Id; sceneKey?: string }): Promise<void>
```

Ask for a name and make a thread, tagging `onto` with it.

### `threadPicker` <sub>function</sub>

```ts
function threadPicker(chapterId: Id, sceneKey?: string): MenuEntry[]
```

Which threads a chapter, or one scene of it, is tagged with: tick them on and off, or make a new one.

### `threadMenu` <sub>function</sub>

```ts
function threadMenu(thread: PlotThread, onto?: { chapterId: Id; sceneKey?: string }): MenuEntry[]
```

Right-click on a thread: rename, recolor, or delete it. On a chapter or
scene (`onto`) it can be taken off; as a column of the plot grid (no
`onto`), moved left or right.

---

## src/features/threads/threads.ts

[Source](../src/features/threads/threads.ts)

Plot threads: storylines (a mystery, a romance, a feud) tagged on chapters
or single scenes and followed through the book. The pure parts: changing
threads and tags, and reading where each thread runs.

### `THREAD_COLORS` <sub>const</sub>

```ts
const THREAD_COLORS: readonly RegionColor[] = ['rose', 'blue', 'amber', 'green', 'violet']
```

Colors handed to new threads in turn (the region tints, less plain).

### `threadList` <sub>function</sub>

```ts
function threadList(project: Pick<Project, 'threads'>): PlotThread[]
```

The project's threads, in order: as they were made, until they're moved in the plot grid.

### `addThread` <sub>function</sub>

```ts
function addThread(project: Project, name: string): { project: Project; id: Id }
```

Add a thread; its color is the least used so far.

### `editThread` <sub>function</sub>

```ts
function editThread(project: Project, id: Id, patch: Partial<Omit<PlotThread, 'id'>>): Project
```

Rename or recolor a thread.

### `setPlotNote` <sub>function</sub>

```ts
function setPlotNote(project: Project, chapterId: Id, threadId: Id, text: string): Project
```

Write what's planned for a thread in a chapter (the plot grid's cells); an
empty note is removed. Starting a note tags the chapter with the thread, if
neither it nor a scene of it has the tag; removing one leaves the tag.

### `plotNotesOf` <sub>function</sub>

```ts
function plotNotesOf(project: Pick<Project, 'threads'>, chapter: Pick<Chapter, 'plotNotes'>): { thread: PlotThread; text: string }[]
```

What's planned in a chapter, thread by thread, in the threads' order.

### `moveThread` <sub>function</sub>

```ts
function moveThread(project: Project, id: Id, by: -1 | 1): Project
```

Move a thread one place earlier or later in the threads' order; the same project at either end.

### `deleteThread` <sub>function</sub>

```ts
function deleteThread(project: Project, id: Id): Project
```

Delete a thread, its tags and its plot notes everywhere.

### `threadsOf` <sub>function</sub>

```ts
function threadsOf(chapter: Pick<Chapter, 'threads' | 'sceneThreads'>, sceneKey?: string): Id[]
```

The threads a chapter (or one scene of it, by key) carries.

### `toggleThread` <sub>function</sub>

```ts
function toggleThread(project: Project, chapterId: Id, threadId: Id, sceneKey?: string): Project
```

Tag or untag a chapter (or one of its scenes) with a thread.

### `ThreadPresence` <sub>interface</sub>

```ts
interface ThreadPresence {
  whole: boolean
  scenes: number[]
  /** Scenes in the chapter. */
  of: number
}
```

Where a thread runs in one chapter: the whole chapter, or some of its scenes (numbers from 1).

### `threadPresence` <sub>function</sub>

```ts
function threadPresence(project: Project, threadId: Id): Record<Id, ThreadPresence>
```

Where a thread runs, by chapter id; chapters it's absent from are left out.

### `chapterHasThread` <sub>function</sub>

```ts
function chapterHasThread(chapter: Pick<Chapter, 'threads' | 'sceneThreads'>, threadId: Id): boolean
```

Whether a chapter carries a thread at all (whole, or in a scene).

### `QuietThread` <sub>interface</sub>

```ts
interface QuietThread {
  thread: PlotThread
  /** Index in the manuscript of the last chapter it ran in. */
  last: number
}
```

A thread gone quiet: where it last ran.

### `QUIET_FOR` <sub>const</sub>

```ts
const QUIET_FOR = 3
```

Chapters a thread has to be missing for before it's worth a word.

### `quietThreads` <sub>function</sub>

```ts
function quietThreads(project: Project, chapterId: Id): QuietThread[]
```

Threads that ran before this chapter but not for `QUIET_FOR` chapters or
more, and don't come back here or later: longest quiet first.

---

## src/features/timeline/TimelineView.tsx

[Source](../src/features/timeline/TimelineView.tsx)

### `TimelineView` <sub>component</sub>

```ts
function TimelineView()
```

Story-order view: chapters sorted by their story day (flashbacks flagged),
with a lane per codex entry showing which chapters mention it. Days and
time labels are edited on the cards. "Whole book" (preference
`timelineWhole`) narrows the columns to fit every chapter side by side.

---

## src/features/timeline/timeline.ts

[Source](../src/features/timeline/timeline.ts)

The timeline model: chapters in story order (by `storyDay`), and for each
codex entry, how often it's mentioned in each chapter. Pure, so the view
stays thin and this stays tested.

### `TimelineColumn` <sub>interface</sub>

```ts
interface TimelineColumn {
  chapterId: Id
  title: string
  /** Position in the manuscript, from 1. */
  number: number
  storyDay?: number
  storyTime?: string
  /** Story time since the previous placed column, when both are placed and it's more than 0. */
  gapBefore?: number
  /**
   * Told out of order: an earlier chapter of the manuscript happens later in
   * the story (a flashback, or a prologue set in the past).
   */
  flashback: boolean
}
```

One chapter as a timeline column.

### `TimelineLane` <sub>interface</sub>

```ts
interface TimelineLane {
  /** The codex entry's id, or the thread's. */
  entryId: Id
  name: string
  kind: CodexKind | 'thread'
  /** A thread's color (its region tint). */
  color?: RegionColor
  /** Mentions per chapter id; chapters with none are absent. */
  mentions: Record<Id, number>
  /** Chapters it appears in. */
  chapterCount: number
  /**
   * In chapters with more than one scene: how many scenes there are, and which
   * (numbers from 1) mention it.
   */
  scenes: Record<Id, { of: number; in: number[] }>
  /** On a plot thread's lane: what the plot grid plans for it, by chapter. */
  notes?: Record<Id, string>
}
```

One codex entry (or plot thread) as a lane: mentions per chapter.

### `Timeline` <sub>interface</sub>

```ts
interface Timeline {
  /** Chapters with a story day, in story order (ties keep manuscript order). */
  placed: TimelineColumn[]
  /** Chapters without one, in manuscript order. */
  unplaced: TimelineColumn[]
  /** Entries mentioned at least once, most widespread first. */
  lanes: TimelineLane[]
  /** Entries of the chosen kinds that are never mentioned. */
  unmentioned: number
}
```

What the timeline view draws.

### `LaneFilter` <sub>type</sub>

```ts
type LaneFilter = CodexKind | 'all' | 'threads'
```

Which lanes to show: codex entries of a kind (or all), or plot threads.

### `buildTimeline` <sub>function</sub>

```ts
function buildTimeline(project: Project, filter: LaneFilter = 'character'): Timeline
```

Build the timeline for `project`, with lanes for entries of `filter` kind.

### `parseStoryDay` <sub>function</sub>

```ts
function parseStoryDay(text: string): number | undefined
```

Parse a story day typed by the writer: any number, including negative and
decimal ("-40", "2.5"). Empty or invalid means "not placed".

### `dayLabel` <sub>function</sub>

```ts
function dayLabel(day: number): string
```

"Day 3", "Day 2.5", "Day −40", for display.

---

## src/features/updates/UpdateNotice.tsx

[Source](../src/features/updates/UpdateNotice.tsx)

### `UpdateNotice` <sub>component</sub>

```ts
function UpdateNotice()
```

The note at the bottom left when a newer version is offered, inside a
project (on the welcome screen the companion's bubble offers it instead).
The companion brings it up in their own voice, with the version and a few
lines of what's new; What's new shows the rest, Later puts it off for the
session, Install and restart saves first. While it downloads, its progress,
still in their voice. Quiet: no sound, never in front of a dialog, and it
only slides in (or not at all, with reduced motion).

---

## src/features/updates/UpdateSettings.tsx

[Source](../src/features/updates/UpdateSettings.tsx)

### `UpdateSettings` <sub>component</sub>

```ts
function UpdateSettings()
```

Settings → Updates: this version, whether to check at startup, and a check
now. (The section's heading and note come from the Settings dialog.)

---

## src/features/updates/updateStore.ts

[Source](../src/features/updates/updateStore.ts)

New versions of Inkwell: checked quietly as soon as the desktop app
starts (unless the writer turned that off), or on request (Help → Check for
updates…). An update is only offered: nothing downloads or installs until
the writer says so, and their work is saved first.

### `UpdateStatus` <sub>type</sub>

```ts
type UpdateStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'available'; update: AvailableUpdate }
  /** Downloading (progress 0..1, or null while the size is unknown), then installing. */
  | { kind: 'installing'; update: AvailableUpdate; progress: number | null }
```

Where the update stands.

### `useUpdateStore` <sub>const</sub>

```ts
const useUpdateStore
```

The update state, for the notice, the dialog and Settings.

### `LAUNCH_CHECK_DELAY` <sub>const</sub>

```ts
const LAUNCH_CHECK_DELAY = 0
```

How long after startup the quiet check waits, ms. None: the offer should
come before the writer is into their work, not interrupt it later.
(It still runs after the first paint, and never holds up opening a project.)

### `setUpdateSource` <sub>function</sub>

```ts
function setUpdateSource(next?: () => Promise<AvailableUpdate | null>): void
```

Replace where updates come from (tests, and trying the notice in the
browser preview). Pass nothing to go back to the update server.

### `checkForUpdates` <sub>function</sub>

```ts
async function checkForUpdates({ quiet }: { quiet: boolean }): Promise<void>
```

Ask for a newer version. Quiet (the check at startup): an update shows the
notice, anything else says nothing. Asked for (Help, Settings): the answer
is always said, including "you're up to date" and a failed check.

### `updateLater` <sub>function</sub>

```ts
function updateLater(): void
```

Hide the notice for the offered version until next time Inkwell starts (or the writer checks again).

### `installUpdate` <sub>function</sub>

```ts
async function installUpdate(): Promise<void>
```

Install the offered update: save the open project, download, install, and
restart. If the work can't be saved, the update waits: nothing is lost to it.

### `scheduleLaunchCheck` <sub>function</sub>

```ts
function scheduleLaunchCheck(delay = LAUNCH_CHECK_DELAY): () => void
```

The quiet check, right at startup, when the writer allows it. Call
once from the app shell.
- **Returns:** a function that cancels it (if it hasn't run yet).

---

## src/features/updates/updateTalk.ts

[Source](../src/features/updates/updateTalk.ts)

### `UpdateSpeaker` <sub>interface</sub>

```ts
interface UpdateSpeaker {
  persona: boolean
}
```

Who's speaking: a companion with a character, or plain Inkwell.

### `offerLine` <sub>function</sub>

```ts
function offerLine(who: UpdateSpeaker, version: string): string
```

The offer, in the card inside a project.

### `progressLine` <sub>function</sub>

```ts
function progressLine(who: UpdateSpeaker, done: number | null): string
```

While it downloads (`done` 0..100, or null while the size is unknown), then installs.

### `highlights` <sub>function</sub>

```ts
function highlights(notes: string | undefined, max = 3): { lines: string[]; more: boolean }
```

A few lines of what's new for the card: the notes' first bullet points, or
their first sentence when they have none. `more` says the notes hold more
than that (What's new shows them all).

### `NotesBlock` <sub>type</sub>

```ts
type NotesBlock =
  | { kind: 'heading'; text: Run[] }
  | { kind: 'paragraph'; text: Run[] }
  | { kind: 'list'; items: Run[][] }
```

One block of release notes: a heading, a paragraph or a list. Text runs keep **bold** apart.

### `Run` <sub>interface</sub>

```ts
interface Run {
  text: string
  bold: boolean
}
```

A run of text, bold or not.

### `notesBlocks` <sub>function</sub>

```ts
function notesBlocks(notes: string): NotesBlock[]
```

Release notes (plain text or simple Markdown) as blocks for the What's new
dialog: `#` headings, `-`/`*` lists, paragraphs split by blank lines.
Anything fancier shows as its words.

---

## src/features/versions/VersionsDialog.tsx

[Source](../src/features/versions/VersionsDialog.tsx)

### `VersionsDialog` <sub>component</sub>

```ts
function VersionsDialog()
```

File → Versions…: the whole book kept under a name, to compare with how it
is now, bring a chapter back from, or go back to.

---

## src/features/versions/versions.ts

[Source](../src/features/versions/versions.ts)

Version tags: the whole book kept under a name ("First draft complete"),
to compare with or go back to. Unlike backups (features/project/backups.ts)
they're taken only when the writer asks, and kept until the writer deletes
them. Pure rules here; the repository reads and writes the files
(`versions/<id>.json` in the project's folder).

### `VersionTag` <sub>interface</sub>

```ts
interface VersionTag {
  id: Id
  name: string
  /** ISO time. */
  takenAt: string
  project: Project
}
```

A tagged version: its name, when it was taken, and the book as it was (pictures aside, as in a backup).

### `newVersion` <sub>function</sub>

```ts
function newVersion(name: string, project: Project, now = new Date()): VersionTag
```

A new version of the book as it is now.

### `versionNameProblem` <sub>function</sub>

```ts
function versionNameProblem(name: string, versions: Pick<VersionTag, 'id' | 'name'>[], own?: Id): string | null
```

Why a name can't be used for a version, or null. Names are new among the book's versions (any case).

### `byNewest` <sub>function</sub>

```ts
const byNewest = (a: VersionTag, b: VersionTag) => …
```

Newest first.

### `wordsIn` <sub>function</sub>

```ts
const wordsIn = (p: Pick<Project, 'chapters' | 'chapterOrder'>) => …
```

Words in a project's chapters.

### `ChapterRef` <sub>interface</sub>

```ts
interface ChapterRef {
  id: Id
  /** Its number in the book it's in (1-based). */
  number: number
  title: string
}
```

A chapter in a comparison: where it is now (or was), and its title.

### `ChangedChapter` <sub>interface</sub>

```ts
interface ChangedChapter extends ChapterRef {
  comparison: Comparison
  /** Its title in the version, when it differs. */
  titleThen?: string
}
```

A chapter changed since the version: what was cut and added, and its title then if it was renamed.

### `VersionChanges` <sub>interface</sub>

```ts
interface VersionChanges {
  /** Chapters written since (in the book's order). */
  added: ChapterRef[]
  /** Chapters the version has that the book doesn't now (in the version's order). */
  removed: ChapterRef[]
  /** Chapters in both whose text or title differs (in the book's order). */
  changed: ChangedChapter[]
  /** Chapters in both, in a different order. */
  reordered: boolean
  wordsThen: number
  wordsNow: number
  /** Nothing differs. */
  same: boolean
}
```

How the book now differs from a version, chapter by chapter.

### `compareVersion` <sub>function</sub>

```ts
function compareVersion(then: Pick<Project, 'chapters' | 'chapterOrder'>, now: Pick<Project, 'chapters' | 'chapterOrder'>): VersionChanges
```

How `now` differs from the version `then` of the same book.

---

## src/features/versions/versionsStore.ts

[Source](../src/features/versions/versionsStore.ts)

The book's tagged versions, as the Versions dialog uses them: tag the book
as it is now, rename or delete a version, bring back one chapter's text
from it, or restore the whole book to it (one undo step).

### `useVersionsStore` <sub>const</sub>

```ts
const useVersionsStore
```

The tagged versions of the open book (VersionsDialog.tsx shows them).

### `loadVersions` <sub>function</sub>

```ts
async function loadVersions(): Promise<void>
```

Read the open book's versions.

### `tagVersion` <sub>function</sub>

```ts
async function tagVersion(name: string): Promise<VersionTag>
```

Tag the book as it is now.
@throws When the name can't be used or the version can't be written.

### `renameVersion` <sub>function</sub>

```ts
async function renameVersion(id: Id, name: string): Promise<void>
```

Rename a version.
@throws When the name can't be used or the version can't be written.

### `deleteVersion` <sub>function</sub>

```ts
async function deleteVersion(id: Id): Promise<void>
```

Delete a version for good.

### `restoreVersion` <sub>function</sub>

```ts
function restoreVersion(id: Id): void
```

Put the book back as it was in a version: its chapters, codex, canvas and
the rest, as one undo step. Pictures, the word log and the dictionary stay
as they are now (as when restoring a backup).

### `restoreChapterFrom` <sub>function</sub>

```ts
async function restoreChapterFrom(id: Id, chapterId: Id): Promise<void>
```

Bring back one chapter's text (and title) from a version, keeping a
snapshot of how it is now first.

---

## src/features/wordwatch/WordWatchDialog.tsx

[Source](../src/features/wordwatch/WordWatchDialog.tsx)

### `WordWatchDialog` <sub>component</sub>

```ts
function WordWatchDialog()
```

Word watch: turn it on, choose what it marks, and build the book's watch list.

---

## src/features/wordwatch/suggestWatch.ts

[Source](../src/features/wordwatch/suggestWatch.ts)

The companion helping build the watch list. She's sent counts, never the
prose: the book's most used words and two-word phrases and its -ly adverbs
(each with how often it comes up), plus the list so far. What comes back is
only offered; nothing is added until the writer says so.

### `WatchSuggestion` <sub>interface</sub>

```ts
interface WatchSuggestion {
  word: string
  why: string
}
```

One suggested entry and why it's worth watching.

### `watchMessages` <sub>function</sub>

```ts
function watchMessages(project: Project): ChatMessage[]
```

The messages asking which of the book's frequent words are worth watching.

### `parseWatchSuggestions` <sub>function</sub>

```ts
function parseWatchSuggestions(reply: string, project: Pick<Project, 'watchWords'>): WatchSuggestion[]
```

Read the reply: tidied entries with their reasons, skipping ones already on
the list, repeats and anything longer than a short phrase. Throws when the
reply isn't JSON.

---

## src/features/wordwatch/watchList.ts

[Source](../src/features/wordwatch/watchList.ts)

Changing the book's watch list. Entries are tidied (see `cleanEntry`), kept
in the order added, and never repeated; an empty list is removed.

### `addWatchWords` <sub>function</sub>

```ts
function addWatchWords(project: Project, entries: readonly string[]): Project
```

The project with these entries added to its watch list (blank and repeated ones skipped).

### `removeWatchWord` <sub>function</sub>

```ts
function removeWatchWord(project: Project, entry: string): Project
```

The project with one entry taken off its watch list.

### `changeWatchList` <sub>function</sub>

```ts
const changeWatchList = (fn: (p: Project) => Project, label: string) => …
```

Change the watch list as one undo step.

---

## src/features/wordwatch/wordWatch.ts

[Source](../src/features/wordwatch/wordWatch.ts)

Word watch: finding the words a writer leans on, all on this computer.

Five kinds of mark, each one optional:
- `style`: spellings the book's house style avoids ("gray" where it prefers "grey").
- `list`: words and phrases on the book's own watch list ("just", "began to").
- `adverb`: words ending in -ly that are adverbs (a list of common -ly
  adjectives and nouns, like "lovely" or "family", is left alone).
- `overused`: content words a chapter uses far more often than usual.
- `opening`: sentences in a row that start with the same word.

Everything works on blocks of text (paragraphs), so the editor can turn the
hits into marks and the dialog can count them. Names from the codex are
never flagged as adverbs or as overused.

### `WatchKind` <sub>type</sub>

```ts
type WatchKind = 'style' | 'list' | 'adverb' | 'overused' | 'opening'
```

The kinds of thing word watch can mark.

### `WATCH_KINDS` <sub>const</sub>

```ts
const WATCH_KINDS: { kind: WatchKind; label: string }[]
```

Every kind, in the order they're shown.

### `WatchHit` <sub>interface</sub>

```ts
interface WatchHit {
  /** Which block (paragraph) it's in. */
  block: number
  /** Character offsets inside that block. */
  from: number
  to: number
  kind: WatchKind
  /** The word or phrase as it's counted (lower case). */
  word: string
  /** What the mark means, for its tooltip. */
  tip: string
}
```

One marked stretch of a block.

### `WatchOptions` <sub>interface</sub>

```ts
interface WatchOptions {
  /** The book's watch list. */
  list?: readonly string[]
  /** The house style's preferred spellings: each `not` is marked, pointing to its `use`. */
  prefer?: readonly { use: string; not: readonly string[] }[]
  /** Kinds turned off. */
  off?: readonly WatchKind[]
  /** Words never flagged as adverbs or overused (codex names, lower case). */
  names?: ReadonlySet<string>
}
```

What to look for.

### `watchKey` <sub>function</sub>

```ts
const watchKey = (word: string) => …
```

Lower case, with curly apostrophes made straight.

### `isAdverb` <sub>function</sub>

```ts
function isAdverb(key: string): boolean
```

An -ly word that is (most likely) an adverb.

### `wordCounts` <sub>function</sub>

```ts
function wordCounts(blocks: readonly string[], names?: ReadonlySet<string>): { counts: Map<string, number>; total: number }
```

How many times each countable word is used, and how many words there are in all.

### `overusedWords` <sub>function</sub>

```ts
function overusedWords(blocks: readonly string[], names?: ReadonlySet<string>, skip?: ReadonlySet<string>): { word: string; count: number }[]
```

The words a stretch of text uses far more than usual, most used first.

### `cleanEntry` <sub>function</sub>

```ts
function cleanEntry(entry: string): string
```

Tidy a watch-list entry: trimmed, single-spaced, lower case. Empty when there's nothing to watch.

### `watchBlocks` <sub>function</sub>

```ts
function watchBlocks(blocks: readonly string[], options: WatchOptions = {}): WatchHit[]
```

Everything word watch marks in these blocks (one hit per stretch of text, the list first).

### `tallyHits` <sub>function</sub>

```ts
function tallyHits(hits: readonly WatchHit[]): { kind: WatchKind; word: string; count: number }[]
```

How often each watched word was marked, most first.

### `blocksOf` <sub>function</sub>

```ts
const blocksOf = (doc: JSONContent | undefined): string[] => …
```

A chapter's paragraphs as plain text.

### `codexWords` <sub>function</sub>

```ts
function codexWords(codex: Project['codex']): Set<string>
```

Every name and alias in the codex, split into lower-case words (never flagged).

### `BookWord` <sub>interface</sub>

```ts
interface BookWord {
  word: string
  count: number
  /** Uses per 1,000 words of the book. */
  per1000: number
}
```

A word or phrase the book uses, with how often.

### `bookWords` <sub>function</sub>

```ts
function bookWords(project: Project, limit = 40): { words: BookWord[]; phrases: BookWord[]; adverbs: BookWord[]; total: number }
```

The book's most used words and two-word phrases (with at least one word
that isn't a function word), for building a watch list. Names are left out.

---

## src/features/wordwatch/wordWatchExtension.ts

[Source](../src/features/wordwatch/wordWatchExtension.ts)

TipTap extension: word watch in the chapter being written (off unless the
writer turns it on). Each hit from `watchBlocks` becomes a faint highlight,
`watch-mark watch-mark--<kind>`, with what it means in its tooltip. Marks
follow edits as you type and are found again after a pause, or at once when
the preference, the watch list or the codex changes.

### `wordWatchKey` <sub>const</sub>

```ts
const wordWatchKey = new PluginKey<DecorationSet>('wordWatch')
```

Plugin key; a transaction with this meta set to true asks for the marks to be found again.

### `WordWatch` <sub>const</sub>

```ts
const WordWatch
```

Word watch in the prose (see the file comment).

---

## src/features/wordwatch/wordWatchStore.ts

[Source](../src/features/wordwatch/wordWatchStore.ts)

### `useWordWatchStore` <sub>const</sub>

```ts
const useWordWatchStore
```

Whether the word watch dialog is open.

---

## src/features/wrapUp/WrapUpPanel.tsx

[Source](../src/features/wrapUp/WrapUpPanel.tsx)

### `WrapUpPanel` <sub>component</sub>

```ts
function WrapUpPanel()
```

The session wrap-up, in the companion's panel: two lines on what changed
today in the chapter just left, with "Keep as a note" and a close button.
Quiet: nothing shows unless it's switched on (Settings → Companion).

---

## src/features/wrapUp/wrapUp.ts

[Source](../src/features/wrapUp/wrapUp.ts)

Session wrap-up (opt-in): when the writer leaves a chapter they changed
today, the companion sums up what changed in two short lines, which can be
kept as a note. The pure parts: comparing the chapter with how it was when
it was opened today, the prompt, and reading the reply.

Only today's writing is sent: the paragraphs that changed since the
chapter was first opened today. Never past conversations.

### `WRAP_UP_MIN_WORDS` <sub>const</sub>

```ts
const WRAP_UP_MIN_WORDS = 40
```

Fewest words changed before a wrap-up is worth asking for.

### `WRAP_UP_MAX_CHARS` <sub>const</sub>

```ts
const WRAP_UP_MAX_CHARS = 6000
```

Most characters of changes sent.

### `ParagraphChange` <sub>type</sub>

```ts
type ParagraphChange =
  | { kind: 'added'; text: string }
  | { kind: 'removed'; text: string }
  | { kind: 'changed'; before: string; after: string }
```

One change between the opening text and now.

### `ChapterChanges` <sub>interface</sub>

```ts
interface ChapterChanges {
  changes: ParagraphChange[]
  /** Words added plus words removed (a rewritten word counts on both sides). */
  words: number
}
```

What changed in a chapter, paragraph by paragraph, and how many words that touched.

### `chapterChanges` <sub>function</sub>

```ts
function chapterChanges(before: string, after: string): ChapterChanges
```

Compare a chapter's text (one paragraph per line, as `docToText` gives it)
with how it was. Paragraphs found unchanged on both sides are left out;
the rest are paired in reading order, so an edited paragraph shows as
changed rather than as one removed and one added.

### `worthWrapping` <sub>function</sub>

```ts
const worthWrapping = (c: ChapterChanges): boolean => …
```

Whether the changes are enough to sum up.

### `describeChanges` <sub>function</sub>

```ts
function describeChanges(changes: ParagraphChange[], max = WRAP_UP_MAX_CHARS): string
```

The changes as text for the prompt, within `max` characters (later ones are dropped, and said to be).

### `wrapUpMessages` <sub>function</sub>

```ts
function wrapUpMessages(persona: string, title: string, changes: ParagraphChange[]): ChatMessage[]
```

The messages asking for a two-line summary.
- `persona`: The companion's system prompt opening (`companionPrompt`).

### `parseWrapUp` <sub>function</sub>

```ts
function parseWrapUp(reply: string): string[]
```

Read the reply into at most two lines, without list markers, quotes or headings.

### `wrapUpNote` <sub>function</sub>

```ts
function wrapUpNote(title: string, day: string, lines: string[]): string
```

The note kept from a wrap-up: the chapter and day, then the two lines.

---

## src/features/wrapUp/wrapUpStore.ts

[Source](../src/features/wrapUp/wrapUpStore.ts)

### `useWrapUpStore` <sub>const</sub>

```ts
const useWrapUpStore
```

The current wrap-up, if any, in the companion's panel.

### `sumUpToday` <sub>function</sub>

```ts
function sumUpToday(chapterId: Id): boolean
```

Sum up what changed in a chapter today (since it was opened, or last summed up).
- **Returns:** false when there isn't enough to sum up.

---

## src/lib/color/color.ts

[Source](../src/lib/color/color.ts)

### `Rgba` <sub>interface</sub>

```ts
interface Rgba {
  r: number
  g: number
  b: number
  a: number
}
```

A color: red, green and blue 0..255, alpha 0..1.

### `Hsva` <sub>interface</sub>

```ts
interface Hsva {
  h: number
  s: number
  v: number
  a: number
}
```

Hue 0..360, saturation and value 0..1, alpha 0..1.

### `parseColor` <sub>function</sub>

```ts
function parseColor(value: string): Rgba | null
```

Read a color in one of the forms skins use, or null for anything else
(gradients, `transparent`, named colors, shadows).

### `formatColor` <sub>function</sub>

```ts
function formatColor({ r, g, b, a }: Rgba): string
```

Write a color the way skins do: `#rrggbb` when opaque, else `rgb(r g b / a)`.

### `rgbToHsv` <sub>function</sub>

```ts
function rgbToHsv({ r, g, b, a }: Rgba): Hsva
```

The same color as hue, saturation and value.

### `hsvToRgb` <sub>function</sub>

```ts
function hsvToRgb({ h, s, v, a }: Hsva): Rgba
```

The same color as red, green and blue.

### `over` <sub>function</sub>

```ts
function over(top: Rgba, bottom: Rgba): Rgba
```

Paint `top` over an opaque `bottom`; the result is opaque.

### `luminance` <sub>function</sub>

```ts
function luminance({ r, g, b }: Rgba): number
```

WCAG relative luminance of an opaque color.

### `contrastRatio` <sub>function</sub>

```ts
function contrastRatio(a: Rgba, b: Rgba): number
```

WCAG contrast ratio between two opaque colors (1 to 21).

---

## src/lib/crypto/sealing.ts

[Source](../src/lib/crypto/sealing.ts)

Project encryption's cryptography, on the platform's WebCrypto only.

Every file of an encrypted project is sealed with one random data key
(AES-256-GCM). The data key itself is kept in the project's
`encryption.json`, wrapped twice: once with a key derived from the
password (PBKDF2-SHA-256, 600,000 rounds), once with a key derived from the
recovery key shown when encryption was turned on. Changing the password
rewraps the data key; no file has to be written again.

A sealed file is the bytes `INKWELL` + 0x01, a 12-byte nonce, then the
ciphertext (with its tag). Anything else is read as a plain file, so a
folder half-way through being encrypted (or decrypted) still opens.

### `WrappedKey` <sub>interface</sub>

```ts
interface WrappedKey {
  /** Base64 nonce. */
  iv: string
  /** Base64 ciphertext of the raw data key. */
  data: string
}
```

The data key, wrapped with a key derived from a password or the recovery key.

### `EncryptionHeader` <sub>interface</sub>

```ts
interface EncryptionHeader {
  format: 'inkwell-encryption'
  version: 1
  /** Random; names the remembered key in the OS keychain. */
  id: string
  kdf: { name: 'PBKDF2'; hash: 'SHA-256'; iterations: number; salt: string }
  password: WrappedKey
  recovery: WrappedKey
  /** A known text sealed with the data key, to check a remembered key still fits. */
  check: string
}
```

`encryption.json`: how to get from the password (or recovery key) to the data key. Holds no secret on its own.

### `ProjectKey` <sub>interface</sub>

```ts
interface ProjectKey {
  key: CryptoKey
  header: EncryptionHeader
}
```

An unlocked project's key, with the header it came from.

### `SEALED_TEXT_PREFIX` <sub>const</sub>

```ts
const SEALED_TEXT_PREFIX = 'inkwell-sealed:'
```

How a sealed text starts where only text can be kept (the browser preview's localStorage).

### `toBase64` <sub>function</sub>

```ts
function toBase64(bytes: Uint8Array): string
```

Base64 of bytes.

### `fromBase64` <sub>function</sub>

```ts
function fromBase64(text: string): Uint8Array<ArrayBuffer>
```

Bytes of base64.

### `newRecoveryKey` <sub>function</sub>

```ts
function newRecoveryKey(): string
```

A new recovery key: 25 characters in five groups (125 random bits), e.g. `7K2QD-…`.

### `tidyRecoveryKey` <sub>function</sub>

```ts
function tidyRecoveryKey(typed: string): string
```

A recovery key as typed, tidied: upper case, no spaces or dashes, O read as 0 and I or L as 1.

### `passwordProblem` <sub>function</sub>

```ts
function passwordProblem(password: string): string | null
```

Why a password can't be used, or null.

### `createEncryption` <sub>function</sub>

```ts
async function createEncryption(password: string, recoveryKey: string): Promise<ProjectKey>
```

Encryption for a project: a new data key, wrapped with the password and the recovery key.
- `recoveryKey`: From `newRecoveryKey` (shown to the writer before this is called).

### `unlockWithPassword` <sub>function</sub>

```ts
const unlockWithPassword = (header: EncryptionHeader, password: string) => …
```

The data key from the password, or null when it's the wrong one.

### `unlockWithRecoveryKey` <sub>function</sub>

```ts
const unlockWithRecoveryKey = (header: EncryptionHeader, recoveryKey: string) => …
```

The data key from the recovery key (typed any way), or null when it's the wrong one.

### `changePassword` <sub>function</sub>

```ts
async function changePassword(project: ProjectKey, password: string): Promise<EncryptionHeader>
```

The header with the data key wrapped for a new password (the recovery key still works).

### `keyFits` <sub>function</sub>

```ts
async function keyFits(header: EncryptionHeader, key: CryptoKey): Promise<boolean>
```

Does this key open this header's project (a remembered key may belong to an older encryption)?

### `exportDataKey` <sub>function</sub>

```ts
async function exportDataKey(key: CryptoKey): Promise<string>
```

A data key as base64, to remember in the OS keychain.

### `importRememberedKey` <sub>function</sub>

```ts
async function importRememberedKey(text: string): Promise<CryptoKey | null>
```

A remembered data key back, or null if the text isn't one.

### `readHeader` <sub>function</sub>

```ts
function readHeader(text: string): EncryptionHeader | null
```

Whether `text` is a well-formed `encryption.json`.

### `isSealed` <sub>function</sub>

```ts
function isSealed(bytes: Uint8Array): boolean
```

Whether bytes are a sealed file.

### `sealBytes` <sub>function</sub>

```ts
async function sealBytes(key: CryptoKey, bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>>
```

Seal bytes with the data key.

### `openBytes` <sub>function</sub>

```ts
async function openBytes(key: CryptoKey, sealed: Uint8Array): Promise<Uint8Array<ArrayBuffer>>
```

Open sealed bytes.
@throws if they were changed or sealed with another key.

### `sealText` <sub>function</sub>

```ts
async function sealText(key: CryptoKey, text: string): Promise<string>
```

Seal text into text (for localStorage).

### `openText` <sub>function</sub>

```ts
async function openText(key: CryptoKey, sealed: string): Promise<string>
```

Open text sealed by `sealText`.

---

## src/lib/diagnostics/crashReports.ts

[Source](../src/lib/diagnostics/crashReports.ts)

### `CrashKind` <sub>type</sub>

```ts
type CrashKind = 'render' | 'error' | 'promise'
```

Where an error was caught.

### `CrashReport` <sub>interface</sub>

```ts
interface CrashReport {
  id: string
  kind: CrashKind
  /** What was showing, for render errors: "the canvas", "the companion", "Inkwell". */
  area?: string
  name: string
  message: string
  stack: string
  /** React's component stack, for render errors. */
  componentStack?: string
  /** First and last time it happened (ISO), and how many times. */
  firstSeen: string
  lastSeen: string
  count: number
  /** Inkwell's version, "desktop" or "browser", the system, the skin and view. */
  context: CrashContext
}
```

One kept crash report (repeats of the same error are counted, not kept twice).

### `CrashContext` <sub>interface</sub>

```ts
interface CrashContext {
  version: string
  shell: 'desktop' | 'browser'
  system: string
  skin: string
  view: string
}
```

The app around a crash.

### `CaughtError` <sub>interface</sub>

```ts
interface CaughtError {
  kind: CrashKind
  error: unknown
  area?: string
  componentStack?: string
}
```

What a caught error is turned into.

### `MAX_REPORTS` <sub>const</sub>

```ts
const MAX_REPORTS = 10
```

How many reports are kept (the oldest go first).

### `redact` <sub>function</sub>

```ts
function redact(text: string): string
```

Remove what shouldn't leave the computer: user names in paths, things that
look like keys or tokens, and email addresses.

### `describeError` <sub>function</sub>

```ts
function describeError(error: unknown): { name: string; message: string; stack: string }
```

Name, message and stack of anything thrown, redacted and cut to size.

### `isNoise` <sub>function</sub>

```ts
function isNoise(error: unknown): boolean
```

Errors not worth a report: the browser's own harmless warnings and errors
from other sites' scripts (which carry no detail).

### `signatureOf` <sub>function</sub>

```ts
function signatureOf(r: Pick<CrashReport, 'kind' | 'name' | 'message' | 'stack' | 'area'>): string
```

What makes two reports the same error: name, message, and where it was thrown.

### `makeReport` <sub>function</sub>

```ts
function makeReport(caught: CaughtError, context: CrashContext, now: Date, id: string): CrashReport
```

A new report for an error.

### `addReport` <sub>function</sub>

```ts
function addReport(reports: readonly CrashReport[], report: CrashReport, max = MAX_REPORTS): CrashReport[]
```

Add a report to the kept ones: a repeat of one already kept is counted
(and moves to the top); otherwise it's added, and the oldest go past `max`.

### `reportText` <sub>function</sub>

```ts
function reportText(r: CrashReport, note = ''): string
```

A report as the text of the file the writer saves (and can read before
sending), with their own note on what they were doing, if any.

### `readCrashReports` <sub>function</sub>

```ts
function readCrashReports(v: unknown): CrashReport[]
```

Saved reports, skipping anything malformed.

---

## src/lib/images/images.ts

[Source](../src/lib/images/images.ts)

### `SourceRect` <sub>interface</sub>

```ts
interface SourceRect {
  x: number
  y: number
  w: number
  h: number
}
```

A rectangle of the source image, in its own pixels.

### `coverRect` <sub>function</sub>

```ts
function coverRect(imgW: number, imgH: number, aspect: number, zoom: number, center: { x: number; y: number }): SourceRect
```

The part of an image (`imgW` x `imgH`) shown in a frame of `aspect`
(width / height) at `zoom` (1 = the whole frame just covered), centered on
`center` (0..1 of the image, clamped so the frame never shows past the edge).

### `dataUrlToBytes` <sub>function</sub>

```ts
function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mime: string }
```

A data URL's bytes and type.

### `bytesToDataUrl` <sub>function</sub>

```ts
function bytesToDataUrl(bytes: Uint8Array, mime: string): string
```

Bytes as a data URL of type `mime`.

### `mimeForExtension` <sub>function</sub>

```ts
function mimeForExtension(ext: string): string
```

A type for an image file's extension ('webp' → 'image/webp').

### `imageIdFor` <sub>function</sub>

```ts
async function imageIdFor(dataUrl: string): Promise<string>
```

A stable id for an image's content ("img_" + 16 hex digits of its SHA-256).

### `loadImage` <sub>function</sub>

```ts
function loadImage(src: string): Promise<HTMLImageElement>
```

Load an image from a URL (data URLs included).

### `renderCrop` <sub>function</sub>

```ts
function renderCrop(img: HTMLImageElement, rect: SourceRect, width: number, height: number): string
```

Draw `rect` of `img` at `width` x `height` and return it as WebP (PNG where WebP isn't supported).

### `fitWithin` <sub>function</sub>

```ts
function fitWithin(w: number, h: number, max: number): { w: number; h: number }
```

A size no longer than `max` on either side, keeping its proportions (never enlarged).

### `shrinkImage` <sub>function</sub>

```ts
async function shrinkImage(src: string, max: number): Promise<{ data: string; w: number; h: number }>
```

An image made no longer than `max` on either side, as WebP (PNG where WebP
isn't supported), with its size: for pictures kept whole, like maps.

### `toGray` <sub>function</sub>

```ts
const toGray = (src: string): Promise<string> => …
```

An image as a JPEG in shades of grey, its own size.

### `toJpeg` <sub>function</sub>

```ts
async function toJpeg(src: string, side: number, gray = false): Promise<string>
```

An image as a JPEG no longer than `side` on either side, on white where it was see-through; in shades of grey if asked.

---

## src/lib/platform/clipboard.ts

[Source](../src/lib/platform/clipboard.ts)

Clipboard access that never shows a permission prompt.

In the desktop app, reads go through Tauri's clipboard-manager plugin, which
reads the OS clipboard from Rust. `navigator.clipboard.readText()` would
instead trigger WebView2's native "allow clipboard access?" bar.
In the browser preview we fall back to the web API (the browser may prompt).

### `readClipboardText` <sub>function</sub>

```ts
async function readClipboardText(): Promise<string>
```

Read plain text from the system clipboard.

- **Returns:** The clipboard text, or `''` if it's empty, not text, or unreadable.

### `writeClipboardText` <sub>function</sub>

```ts
async function writeClipboardText(text: string): Promise<boolean>
```

Write plain text to the system clipboard.

- `text`: Text to place on the clipboard.
- **Returns:** `true` on success.

---

## src/lib/platform/env.ts

[Source](../src/lib/platform/env.ts)

### `isTauri` <sub>const</sub>

```ts
const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
```

True when running inside the Tauri shell rather than a plain browser tab.

---

## src/lib/platform/fileSystem.ts

[Source](../src/lib/platform/fileSystem.ts)

Browsing folders for Inkwell's own themed file browser (ui/files): listing
a folder, the usual places (home, documents, desktop, downloads), and
reading a chosen file. Desktop only; the browser preview has no folders to
list, so the browser falls back to the file input there (`canBrowse`).

Browsing reaches every drive, through the app's own commands
(src-tauri/src/folders.rs): listing a folder gives only names, never what's
in the files. Files and folders become readable (and writable) once the
writer chooses them (`allowPath`, `readChosenFile`), as the OS dialog does.

### `FolderEntry` <sub>interface</sub>

```ts
interface FolderEntry {
  name: string
  path: string
  isFolder: boolean
}
```

One thing in a folder.

### `Place` <sub>interface</sub>

```ts
interface Place {
  label: string
  path: string
}
```

A place in the sidebar.

### `canBrowse` <sub>const</sub>

```ts
const canBrowse = isTauri
```

Whether folders can be browsed here (the desktop app), or only a file input (the browser preview).

### `sepOf` <sub>function</sub>

```ts
const sepOf = (path: string) => …
```

The separator a path uses (Windows paths use backslashes).

### `joinPath` <sub>function</sub>

```ts
function joinPath(dir: string, name: string): string
```

A child path.

### `parentOf` <sub>function</sub>

```ts
function parentOf(path: string): string | null
```

The folder a path is in, or null at the top (a drive or "/").

### `crumbsOf` <sub>function</sub>

```ts
function crumbsOf(path: string): Place[]
```

The breadcrumbs of a path, top first: each folder's name and full path.

### `hasExtension` <sub>function</sub>

```ts
const hasExtension = (name: string, extensions: readonly string[]) => …
```

Whether a file name has one of these extensions (any case).

### `sortEntries` <sub>function</sub>

```ts
function sortEntries(entries: FolderEntry[]): FolderEntry[]
```

Folders first, then files, each alphabetical; hidden ones (".git") left out.

### `listFolder` <sub>function</sub>

```ts
async function listFolder(path: string): Promise<FolderEntry[]>
```

What's in a folder. Throws when it can't be read (permissions, gone).

### `listDrives` <sub>function</sub>

```ts
async function listDrives(): Promise<Place[]>
```

The drives there are, for the browser's places ("C:", "D:"; "/" elsewhere).

### `Grant` <sub>interface</sub>

```ts
interface Grant {
  path: string
  folder: boolean
}
```

A folder or file Inkwell may reach outside its own (chosen in the file browser or a system dialog).

### `listGrants` <sub>function</sub>

```ts
async function listGrants(): Promise<Grant[]>
```

Every folder and file Inkwell may reach outside its own ([] in the browser). See src-tauri/src/grants.rs.

### `forgetGrants` <sub>function</sub>

```ts
async function forgetGrants(grants: Grant[]): Promise<void>
```

Forget folders or files: unreachable at once, and gone from the saved list when Inkwell next starts.

### `peekProjectFile` <sub>function</sub>

```ts
async function peekProjectFile(path: string): Promise<string | null>
```

The text of a project's own description file (project.json, series.json or
encryption.json only), read before the folder is chosen, to mark it in the
browser. Null when it isn't there.

### `usualPlaces` <sub>function</sub>

```ts
async function usualPlaces(): Promise<Place[]>
```

Home, Documents, Desktop and Downloads, where this machine has them.

### `readFileBytes` <sub>function</sub>

```ts
async function readFileBytes(path: string): Promise<Uint8Array>
```

Read a file's bytes. Inkwell must already be allowed to (see `readChosenFile`).

### `readChosenFile` <sub>function</sub>

```ts
async function readChosenFile(path: string): Promise<Uint8Array>
```

Read a file the writer chose (or one that has to come with it, like a dictionary's other half): allow it, then read it.

### `allowPath` <sub>function</sub>

```ts
async function allowPath(path: string, kind: 'folder' | 'file'): Promise<void>
```

Let Inkwell read and write what the writer chose in its browser: a folder
and everything in it, or one file (the OS dialog does this by itself).
Never a whole drive, the home folder, system folders or Inkwell's settings;
throws with the reason then.

### `makeFolder` <sub>function</sub>

```ts
async function makeFolder(path: string): Promise<void>
```

Make a new, empty folder (inside the home folder). Throws with a reason when it can't.

### `BAD_NAME_CHARS` <sub>const</sub>

```ts
const BAD_NAME_CHARS = /[<>:"/\\|?*]/
```

Characters Windows doesn't allow in a file or folder name.

### `nameProblem` <sub>function</sub>

```ts
function nameProblem(name: string): string | null
```

Why a file or folder name can't be used, or null when it's fine.

### `withExtension` <sub>function</sub>

```ts
function withExtension(name: string, extension: string): string
```

A file name with its extension, added when it's missing (any case counts).

---

## src/lib/platform/http.ts

[Source](../src/lib/platform/http.ts)

### `API_KEY_SLOT` <sub>const</sub>

```ts
const API_KEY_SLOT = '{{inkwell-api-key}}'
```

Where an API key goes in a request header ("Bearer {{inkwell-api-key}}").
On the desktop the page never holds a saved key: a request carrying this
slot is sent by the native side, which fills in the key saved for that
request's own host and no other (src-tauri/src/keyed.rs).

### `carriesKey` <sub>function</sub>

```ts
function carriesKey(init?: RequestInit): boolean
```

Whether a request carries the key slot in a header.

### `appFetch` <sub>function</sub>

```ts
async function appFetch(input: string, init?: RequestInit): Promise<Response>
```

fetch() that works for local LLM servers. In Tauri the request goes through
the native HTTP plugin, so LM Studio / Ollama / Kobold don't need CORS
enabled; one carrying the API key slot goes through `keyedFetch`.

---

## src/lib/platform/openUrl.ts

[Source](../src/lib/platform/openUrl.ts)

Open a web page in the writer's own browser (a research link). Desktop:
the opener plugin, which the capabilities limit to http and https.
Browser preview: a new tab, with no way back to Inkwell's page.

### `openUrl` <sub>function</sub>

```ts
async function openUrl(url: string): Promise<void>
```

Open an http or https address in the system browser.
@throws When the address isn't http or https (nothing else is ever opened).

---

## src/lib/platform/pickFile.ts

[Source](../src/lib/platform/pickFile.ts)

"Let the user choose a file and read it", e.g. an EPUB cover image.

Desktop: the OS open dialog, then the fs plugin reads the bytes (the dialog
adds the chosen path to the fs scope). Browser preview: a file input.
The OS picker is used until Inkwell's own themed file browser exists
(see docs/plans/file-browser.md).

### `PickedFile` <sub>interface</sub>

```ts
interface PickedFile {
  name: string
  bytes: Uint8Array
}
```

A file the user picked.

### `PickFileRequest` <sub>interface</sub>

```ts
interface PickFileRequest {
  title: string
  /** Shown in the dialog's type filter, e.g. "Images". */
  filterName: string
  /** Extensions without the dot, e.g. `['jpg', 'png']`. */
  extensions: string[]
}
```

What the picker should offer.

### `pickFile` <sub>function</sub>

```ts
async function pickFile(req: PickFileRequest): Promise<PickedFile | null>
```

Ask for one file and read it.
- **Returns:** the file, or null if the user cancelled.

---

## src/lib/platform/saveFile.ts

[Source](../src/lib/platform/saveFile.ts)

Writing a file somewhere the writer chose, for exports. Choosing the place
is Inkwell's own browser (`saveFile` in ui/files); this is the writing,
and the browser preview's download instead.

### `SaveFileRequest` <sub>interface</sub>

```ts
interface SaveFileRequest {
  /** Suggested file name, e.g. `My Novel.docx`. */
  fileName: string
  /** Text or binary content. */
  data: string | Uint8Array
  mime: string
  /** The file type, e.g. "Word document". */
  filterName: string
  /** Extension without the dot, e.g. `docx`. */
  extension: string
}
```

What to save and how to describe it when asking where.

### `safeFileName` <sub>function</sub>

```ts
const safeFileName = (name: string) => …
```

A file name without the characters Windows doesn't allow ("Untitled" if nothing's left).

### `writeFileAt` <sub>function</sub>

```ts
async function writeFileAt(path: string, data: string | Uint8Array): Promise<void>
```

Write text or bytes to a path Inkwell may write (one the writer chose). Desktop only.

### `downloadFile` <sub>function</sub>

```ts
function downloadFile(req: SaveFileRequest): string
```

The browser preview's way to save: a normal download.
- **Returns:** the file name.

### `saveFileWithSystemDialog` <sub>function</sub>

```ts
async function saveFileWithSystemDialog(req: SaveFileRequest): Promise<string | null>
```

Save with the OS's own save dialog (the browser preview: a download), for
when Inkwell's own windows may be down: the crash screen.
- **Returns:** where it was saved, or null if cancelled.

---

## src/lib/platform/secrets.ts

[Source](../src/lib/platform/secrets.ts)

Secrets such as API keys, kept in the OS credential store (Windows
Credential Manager, macOS Keychain, Linux Secret Service) through the
Rust commands in `src-tauri/src/secrets.rs`.

In the browser preview there's no safe place to put them, so they're
held in memory only and forgotten on reload.

### `secretsArePersistent` <sub>const</sub>

```ts
const secretsArePersistent = isTauri
```

True if secrets survive restarts (desktop app), false in the browser preview.

### `hasSecret` <sub>function</sub>

```ts
async function hasSecret(name: string): Promise<boolean>
```

Whether a secret is set, without reading it (the only way to ask about an API key on the desktop).

### `getSecret` <sub>function</sub>

```ts
async function getSecret(name: string): Promise<string | null>
```

Read a secret; null if it was never set. On the desktop, API keys (`api-key:…`) can't be read back.

### `setSecret` <sub>function</sub>

```ts
async function setSecret(name: string, value: string): Promise<void>
```

Store a secret, or remove it when `value` is empty.

---

## src/lib/platform/systemDialogs.ts

[Source](../src/lib/platform/systemDialogs.ts)

The OS's own folder and save dialogs, kept as the fallback behind
Inkwell's themed browser ("Use the system dialog…"): they reach anywhere,
and allow Inkwell to read and write what they pick.
Desktop only.

### `systemFolderDialog` <sub>function</sub>

```ts
async function systemFolderDialog(title: string): Promise<string | null>
```

The OS folder picker. Inkwell may then read and write everything inside
the chosen folder.
- **Returns:** the folder, or null if cancelled.

### `systemSaveDialog` <sub>function</sub>

```ts
async function systemSaveDialog(fileName: string, filterName: string, extension: string): Promise<string | null>
```

The OS save dialog, for one file of one type.
- **Returns:** where to save, or null if cancelled.

---

## src/lib/platform/systemInfo.ts

[Source](../src/lib/platform/systemInfo.ts)

What this computer has for running a model locally: total memory and its
graphics cards. In the desktop app it comes from the Rust command in
`src-tauri/src/system.rs`; in the browser preview, from what the browser
will say (memory rounded and capped, a card's name but not its
memory). Used only for suggesting models; never sent anywhere.

### `GpuInfo` <sub>interface</sub>

```ts
interface GpuInfo {
  name: string
  /** Its own memory in bytes; 0 for integrated graphics or when unknown. */
  vram: number
}
```

A graphics card.

### `SystemInfo` <sub>interface</sub>

```ts
interface SystemInfo {
  /** Total memory in bytes, or null if unknown. */
  memory: number | null
  /** True when `memory` is only a lower bound (the browser's rounded, capped figure). */
  memoryAtLeast: boolean
  gpus: GpuInfo[]
  /** False when graphics cards' own memory couldn't be read (the browser preview), so `vram` 0 means unknown. */
  vramKnown: boolean
}
```

Memory and graphics cards, as far as they could be read.

### `gpuName` <sub>function</sub>

```ts
function gpuName(renderer: string): string
```

A graphics card's name from WebGL's renderer string, without the wrapping:
"ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 (0x00002786) Direct3D11 vs_5_0 ps_5_0, D3D11)"
becomes "NVIDIA GeForce RTX 4070". Software renderers (no real card) give ''.

### `readSystemInfo` <sub>function</sub>

```ts
async function readSystemInfo(): Promise<SystemInfo>
```

Read memory and graphics cards. Never throws: unknowns come back as null or empty.

---

## src/lib/platform/updater.ts

[Source](../src/lib/platform/updater.ts)

Newer versions of the desktop app: the updater plugin asks the update
server (GitHub Releases, see tauri.conf.json) for `latest.json`, and an
update installs only if it carries the updater key's signature. The browser
preview has no updates: the page is always the newest.

### `updatesSupported` <sub>const</sub>

```ts
const updatesSupported = isTauri
```

Whether this build can update itself (the desktop app only).

### `AvailableUpdate` <sub>interface</sub>

```ts
interface AvailableUpdate {
  /** The new version, e.g. "2.0.1". */
  version: string
  /** The version running now. */
  currentVersion: string
  /** When it was published (ISO date), if the server says. */
  date?: string
  /** Its release notes, if any (plain text or Markdown). */
  notes?: string
  /**
   * Download and install it. `onProgress` gets the fraction done, or null
   * while the size is unknown. On Windows the installer closes Inkwell to
   * install, so this may not return there.
   */
  install(onProgress: (fraction: number | null) => void): Promise<void>
}
```

A newer version offered by the update server.

### `findUpdate` <sub>function</sub>

```ts
async function findUpdate(): Promise<AvailableUpdate | null>
```

Ask the update server whether there's a newer version.
- **Returns:** the update, or null when this is the newest (and always in the browser).
@throws When the server can't be reached or its answer isn't valid.

### `restartApp` <sub>function</sub>

```ts
async function restartApp(): Promise<void>
```

Restart Inkwell (after an update has installed). Does nothing in the browser.

---

## src/lib/platform/window.ts

[Source](../src/lib/platform/window.ts)

### `appWindow` <sub>const</sub>

```ts
const appWindow
```

Window actions for the custom title bar. `available` is false in the browser.

---

## src/lib/text/fuzzy.ts

[Source](../src/lib/text/fuzzy.ts)

### `fuzzyScore` <sub>function</sub>

```ts
function fuzzyScore(query: string, target: string): number | null
```

Small subsequence fuzzy matcher for the quick-jump palette.
Consecutive letters and word starts score extra, so "gm" ranks "Glass Marsh" high.

- **Returns:** null when `query` is not a subsequence of `target`; higher is better.

### `fuzzyFilter` <sub>function</sub>

```ts
function fuzzyFilter<T>(query: string, items: T[], key: (item: T) => string): T[]
```

Keep the items whose `key` fuzzy-matches `query`, best match first.

---

## src/lib/text/mentions.ts

[Source](../src/lib/text/mentions.ts)

### `mentionCount` <sub>function</sub>

```ts
function mentionCount(names: string[], text: string): number
```

How many times any of `names` appears in `text` as a whole word,
ignoring case ("Voss" matches "voss" but not "Vossberg"). Each mention
counts once: names are tried longest first, so "Captain Voss" is one
mention, not one of "Captain Voss" and another of its alias "Voss".
Used by the context engine, who-appears-where and the timeline's lanes.

---

## src/lib/text/names.ts

[Source](../src/lib/text/names.ts)

### `NameGuess` <sub>type</sub>

```ts
type NameGuess = 'character' | 'location' | 'unknown'
```

What kind of thing a spotted name probably is, from how it's used.

### `SpottedName` <sub>interface</sub>

```ts
interface SpottedName {
  /** As written, without a possessive ("Voss's" → "Voss"). */
  name: string
  /** How many times it appears. */
  count: number
  /** A guess from the words around it; the writer decides. */
  guess: NameGuess
}
```

A name found in the text.

### `nameInitial` <sub>function</sub>

```ts
function nameInitial(name: string): string
```

The letter a name's face shows: its first letter, skipping a leading title
and "the" ("Captain Voss" → "V", "The Glass Marsh" → "G").

### `findNewNames` <sub>function</sub>

```ts
function findNewNames(text: string, known: string[]): SpottedName[]
```

Names in `text` that none of `known` (codex names and aliases, and words
the writer said aren't names) covers. Most mentioned first.

@example findNewNames('Wren ran to Hollowmere. "Wait," said Wren.', ['Hollowmere'])
// → [{ name: 'Wren', count: 2, guess: 'character' }]

---

## src/lib/text/pickNames.ts

[Source](../src/lib/text/pickNames.ts)

### `foldName` <sub>function</sub>

```ts
function foldName(text: string): string
```

A name as compared: no accents, no capitals, single spaces.

### `nameScore` <sub>function</sub>

```ts
function nameScore(query: string, name: string): number | null
```

How well a name fits what's typed.
- **Returns:** 4 for the name itself, 3 when it starts that way, 2 when every
  word typed starts one of its words, 1 when it holds the text somewhere,
  null when it doesn't. Nothing typed fits everything (0).

### `pickByName` <sub>function</sub>

```ts
function pickByName<T>(query: string, items: T[], names: (item: T) => string[]): T[]
```

The items whose names fit what's typed, best first; ones that fit equally
well keep the order they came in.
- `names`: Every name an item goes by (a name and its aliases); the best one counts.

---

## src/lib/text/words.ts

[Source](../src/lib/text/words.ts)

### `countWords` <sub>function</sub>

```ts
function countWords(text: string): number
```

Count words the way writers expect: contractions and hyphenated words count once.

### `docToText` <sub>function</sub>

```ts
function docToText(doc: JSONContent | undefined): string
```

Flatten a TipTap document to plain text, one paragraph per line.

### `textToDoc` <sub>function</sub>

```ts
function textToDoc(text: string): JSONContent
```

Build a TipTap document from plain text; blank lines separate paragraphs.

### `estimateTokens` <sub>function</sub>

```ts
function estimateTokens(text: string): number
```

Rough token estimate (~4 chars/token for English). Good enough for budgeting.

---

## src/testing/smallStory.ts

[Source](../src/testing/smallStory.ts)

A tiny book for tests: three chapters of two sentences, five codex entries
and one link. Kept apart from the sample story writers see, so that can
change without touching tests.

### `smallStory` <sub>function</sub>

```ts
function smallStory(title = 'The Ember Lantern', author = ''): Project
```

The tiny book, with a fresh id each time.

---

## src/ui/UiLayers.tsx

[Source](../src/ui/UiLayers.tsx)

### `UiLayers` <sub>component</sub>

```ts
function UiLayers()
```

Mounts the themed overlay layers once, and enforces the "no native chrome"
rule for right-clicks: components that want a menu call openContextMenu
(which marks the event handled); anything left over gets the themed text
menu if it's editable or has selected text, and nothing otherwise.

Dev builds: Shift+right-click still opens the native menu (Inspect).

---

## src/ui/background/BackgroundLayer.tsx

[Source](../src/ui/background/BackgroundLayer.tsx)

### `BackgroundLayer` <sub>component</sub>

```ts
function BackgroundLayer()
```

The skin's animated background, behind everything. Mounted once by the app
shell. Also marks <html data-effects="…"> so CSS (scanlines, the rail's
breathing) follows the same level.

---

## src/ui/background/field.ts

[Source](../src/ui/background/field.ts)

What every background renderer offers (hexfield, moonfield, …), and the
WebGL2 plumbing they share. BackgroundLayer only talks to this interface.

### `PanelRect` <sub>interface</sub>

```ts
interface PanelRect {
  x: number
  y: number
  w: number
  h: number
}
```

A panel's screen rectangle, in CSS pixels.

### `SkyFrame` <sub>interface</sub>

```ts
interface SkyFrame {
  /** Moon phase, 0 new … 0.5 full. */
  phase: number
  /** How full the sky is with today's writing, 0..1. */
  fill: number
  /** The moon's place in its daily arc. */
  arc: MoonArc
  /** The sun's place in its daily arc. */
  sun: MoonArc
  /** Dawn, dusk and day. */
  light: DayLight
  /** Which way the moon's lit side faces (bright limb's zenith angle, radians anticlockwise from up). */
  limb: number
  /** Which way the moon's north pole points (zenith angle, radians anticlockwise from up). */
  north: number
}
```

The sky a renderer can show (see ui/sky/sky.ts).

### `FieldRenderer` <sub>interface</sub>

```ts
interface FieldRenderer {
  /** Full, Calm or Still (Still draws one frame and stops). */
  setLevel(level: Exclude<EffectsLevel, 'off'>): void
  setColors(colors: FieldColors): void
  /** Binder, workspace, Lunaris (index 0..2; null = absent) and the focused one (-1 = none). */
  setPanels(panels: (PanelRect | null)[], focused: number): void
  /** Lunaris's tint strength around her panel (0 = off). */
  setLunarisTint(strength: number): void
  /** Pointer position, or null when it leaves the window. */
  setPointer(x: number | null, y: number): void
  /** Something was just typed at (x, y). */
  typingFlare(x: number, y: number): void
  /** An expanding ring (or the renderer's equivalent) from a point. */
  impact(x: number, y: number, strength: number): void
  /** A wave front (or the renderer's equivalent) from a point, travelling at `angle`. */
  syncPulse(x: number, y: number, angle: number): void
  /** The sky's state, for renderers that show one. */
  setSky?(sky: SkyFrame): void
  /** Where the canvas is looking (pan in CSS px, zoom), for renderers with depth. */
  setView?(x: number, y: number, zoom: number): void
  resize(): void
  /** Draw one frame now. */
  redraw(): void
  start(): void
  stop(): void
  dispose(): void
  /** Render scale (1 = full resolution; lowered when frames run slow). */
  readonly scale: number
}
```

A running background. Coordinates are CSS pixels.

### `FULLSCREEN_VERT` <sub>const</sub>

```ts
const FULLSCREEN_VERT
```

One oversized triangle covering the screen, from the vertex id alone.

### `createProgram` <sub>function</sub>

```ts
function createProgram(gl: WebGL2RenderingContext, fragSrc: string, name: string): WebGLProgram
```

Compile and link a fullscreen fragment shader.
@throws with the GPU's error log if it fails.

---

## src/ui/background/fieldEvents.ts

[Source](../src/ui/background/fieldEvents.ts)

### `FieldEvent` <sub>type</sub>

```ts
type FieldEvent =
  /** A straight wave front sweeping out from the origin. */
  | { kind: 'pulse'; from: FieldOrigin }
  /** An expanding ring. `strength` 0..1 (default 0.35). */
  | { kind: 'ripple'; from: FieldOrigin; strength?: number }
  /** A hot flash (ember-colored ring). */
  | { kind: 'heat'; from: FieldOrigin }
```

Something for the field to show. `from` picks the origin: a panel, or a screen point.

### `FieldOrigin` <sub>type</sub>

```ts
type FieldOrigin = 'lunaris' | { x: number; y: number }
```

Where an event starts: Lunaris's avatar, or a point in CSS px.

### `emitFieldEvent` <sub>function</sub>

```ts
function emitFieldEvent(e: FieldEvent)
```

Send an event to the field. Does nothing if no field is running.

### `onFieldEvent` <sub>function</sub>

```ts
function onFieldEvent(fn: Listener): () => void
```

Listen for field events (the background layer does).
- **Returns:** a function that stops listening.

---

## src/ui/background/fieldInputs.ts

[Source](../src/ui/background/fieldInputs.ts)

What the background field reacts to, read straight from the DOM: where the
three main panels are, which one holds focus, and where the text caret is.
Plain functions (no React), so reading them costs no re-renders.

### `PANEL_SELECTORS` <sub>const</sub>

```ts
const PANEL_SELECTORS
```

CSS selectors for field panels 0..2: binder (or project search), workspace, Lunaris.

### `LUNARIS_PANEL` <sub>const</sub>

```ts
const LUNARIS_PANEL = 2
```

Field panel index for Lunaris (her hue and mood reactions center on it).

### `readPanels` <sub>function</sub>

```ts
function readPanels(doc: Pick<Document, 'querySelector'> = document): (PanelRect | null)[]
```

The panels' screen rectangles (null where a panel isn't showing).

### `panelIndexOf` <sub>function</sub>

```ts
function panelIndexOf(el: Element | null): number
```

Which panel contains `el` (normally document.activeElement), or -1.

### `caretPoint` <sub>function</sub>

```ts
function caretPoint(): { x: number; y: number } | null
```

Where the text caret is on screen, or null if there's no visible caret.

### `isTypingKey` <sub>function</sub>

```ts
function isTypingKey(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean
```

Keys that type something (or delete), as opposed to navigation and shortcuts.

---

## src/ui/background/fields/fields.ts

[Source](../src/ui/background/fields/fields.ts)

The backgrounds built on the shared frame loop (shaderField.ts): each is
the common prelude plus its own shader, and its looks.

### `FIELD_SHADERS` <sub>const</sub>

```ts
const FIELD_SHADERS
```

Each field's complete shader source, by background kind (tests read these).

### `FIELD_EXTRA_UNIFORMS` <sub>const</sub>

```ts
const FIELD_EXTRA_UNIFORMS: Record<keyof typeof FIELD_SHADERS, readonly string[]>
```

Uniforms a field declares beyond the shared ones (tests check each shader against these).

### `ECLIPSE_HOLD` <sub>const</sub>

```ts
const ECLIPSE_HOLD = 2.6
```

How long after Lunaris's last thinking pulse the eclipse holds, s (she sends one every 1.8 s).

### `easeEclipse` <sub>function</sub>

```ts
function easeEclipse(current: number, target: number, dt: number): number
```

How far the eclipse moves toward `target` (0 or 1) in `dt` seconds: a slow slide, about 3 s across.

### `createTracefield` <sub>function</sub>

```ts
const createTracefield = (canvas: HTMLCanvasElement): FieldRenderer | null => …
```

Hardlight's circuit traces. @returns null without WebGL2 (see createShaderField).

### `createInkfield` <sub>function</sub>

```ts
const createInkfield = (canvas: HTMLCanvasElement): FieldRenderer | null => …
```

Ink & Void's ink and oil sheen. @returns null without WebGL2.

### `createSunfield` <sub>function</sub>

```ts
const createSunfield = (canvas: HTMLCanvasElement): FieldRenderer | null => …
```

Solaris's sun. @returns null without WebGL2.

### `createRainfield` <sub>function</sub>

```ts
const createRainfield = (canvas: HTMLCanvasElement): FieldRenderer | null => …
```

Neon Rain's city lights behind the rain. @returns null without WebGL2.

### `createOrrery` <sub>function</sub>

```ts
const createOrrery = (canvas: HTMLCanvasElement): FieldRenderer | null => …
```

Astrolabe's brass rings. @returns null without WebGL2.

### `createWindowrain` <sub>function</sub>

```ts
const createWindowrain = (canvas: HTMLCanvasElement): FieldRenderer | null => …
```

Shigure: rain beading and running on a window, a city out of focus beyond. @returns null without WebGL2.

### `createStreetrain` <sub>function</sub>

```ts
const createStreetrain = (canvas: HTMLCanvasElement): FieldRenderer | null => …
```

Yudachi: a street in the evening rain, lamps reflected on the wet road. @returns null without WebGL2.

---

## src/ui/background/hexfield/params.ts

[Source](../src/ui/background/hexfield/params.ts)

### `HexfieldLook` <sub>interface</sub>

```ts
interface HexfieldLook {
  /** Hex circumradius, px. */
  hexR: number
  centerAlpha: number
  rimAlpha: number
  cornerBonus: number
  scanAlpha: number
  /** Diagonal scan period, ms (0 = no scan). */
  scanPeriod: number
  /** Domain warp strength, px. */
  shimmer: number
  /** Overall brightness multiplier. */
  amp: number
  /** Multiplier on elapsed time (lower = slower). */
  timeScale: number
  /** Random impacts, sync pulses and burnouts. */
  events: boolean
  /** Frames per second cap. */
  fps: number
  /** Ambient strength deep inside the workspace (0..1): the quiet zone behind the writer's work. */
  quiet: number
}
```

Look of the lattice at one effects level.

### `FULL` <sub>const</sub>

```ts
const FULL: HexfieldLook
```

Full: Omega's field with every event, retuned for legibility: bigger,
fainter cells (Omega: r 22, center .22, rim .55) and a quiet zone behind the
workspace, so the lattice frames the work instead of sitting under it.

### `CALM` <sub>const</sub>

```ts
const CALM: HexfieldLook
```

Calm: slower, dimmer breathing; no random events (reactions still show).

### `STATIC` <sub>const</sub>

```ts
const STATIC: HexfieldLook = { ...CALM, scanPeriod: 0, shimmer: 0, events: false, fps: 0 }
```

Static: one still frame of the calm look.

### `Rgb` <sub>type</sub>

```ts
type Rgb = [number, number, number]
```

An RGB color with channels 0..1.

### `parseCssColor` <sub>function</sub>

```ts
function parseCssColor(value: string): Rgb | null
```

Parse a CSS color as written in tokens: `#rgb`, `#rrggbb`(`aa`), `rgb(r g b)`,
`rgb(r, g, b)` with optional alpha (ignored).
- **Returns:** channels 0..1, or null if the format isn't recognized.

### `FieldColors` <sub>interface</sub>

```ts
interface FieldColors {
  dim: Rgb
  bright: Rgb
  heat: Rgb
  lunaris: Rgb
  /** The sky at dawn and dusk (Moonfield, Solaris); Neon Rain's third sign color. */
  twilight: Rgb
}
```

Field colors read from the skin's tokens.

### `FALLBACK_COLORS` <sub>const</sub>

```ts
const FALLBACK_COLORS: FieldColors
```

Omega's HexShield colors, used if a token can't be read.

### `readFieldColors` <sub>function</sub>

```ts
function readFieldColors(style: Pick<CSSStyleDeclaration, 'getPropertyValue'>): FieldColors
```

Read the field colors from CSS custom properties (the active skin's tokens).

---

## src/ui/background/hexfield/renderer.ts

[Source](../src/ui/background/hexfield/renderer.ts)

The Hexfield renderer: raw WebGL2, one fullscreen triangle, the ported
fragment shader, and the event schedulers (impacts, sync pulses, typing
flares) that feed it.

What it adds over Omega's original: an FPS cap, a render-scale that drops
automatically if frames run long, a Static level that draws one frame, and
start/stop so the caller can pause it when the window is hidden.

### `Hexfield` <sub>interface</sub>

```ts
interface Hexfield extends FieldRenderer {
  /** Use a specific look (level + timing). A look with fps 0 draws one frame and stops. */
  setLook(look: HexfieldLook): void
}
```

The hexfield: the common renderer API plus direct control of its look.

### `HEXFIELD_UNIFORMS` <sub>const</sub>

```ts
const HEXFIELD_UNIFORMS: readonly string[] = UNIFORMS
```

Uniform names the renderer sets; a test checks the shader declares exactly these.

### `createHexfield` <sub>function</sub>

```ts
function createHexfield(canvas: HTMLCanvasElement): Hexfield | null
```

Start the field on a canvas.
- **Returns:** the controller, or null if WebGL2 isn't available or the shader
  fails (the caller then shows the CSS fallback).

---

## src/ui/background/moonfield/renderer.ts

[Source](../src/ui/background/moonfield/renderer.ts)

The Moonfield renderer (Selene's sky): stars at three depths that shift a
little as the canvas pans and zooms and as the pointer moves (parallax),
the moon at tonight's phase on its daily arc, dawn and dusk light, stars
born as you type, Lunaris's halo, and rare meteors. Same runtime
rules as the hexfield: FPS cap, Still draws one frame, render scale drops
when frames run late, start/stop for hidden windows.

### `MOONFIELD_UNIFORMS` <sub>const</sub>

```ts
const MOONFIELD_UNIFORMS: readonly string[] = UNIFORMS
```

Uniform names the renderer sets; a test checks the shader declares exactly these.

### `createMoonfield` <sub>function</sub>

```ts
function createMoonfield(canvas: HTMLCanvasElement): FieldRenderer | null
```

Start the sky on a canvas.
- **Returns:** the controller, or null if WebGL2 isn't available or the shader fails.

---

## src/ui/background/shaderField.ts

[Source](../src/ui/background/shaderField.ts)

The frame loop the newer backgrounds share (tracefield, inkfield, orrery,
sunfield, rainfield):
one fragment shader, one fixed set of uniforms, and the runtime rules every
field follows: an FPS cap, Still draws one frame, the render scale drops
while frames run late, start/stop for hidden windows. Each field is then
only its shader and its looks.

Coordinates passed to the shader are canvas pixels (CSS px × scale), with
y down like the DOM; shaders flip `gl_FragCoord.y` themselves.

Every shader written for this loop declares exactly SHADER_FIELD_UNIFORMS
and outputs premultiplied color (WebView2 composites canvases that way).

### `FieldLook` <sub>interface</sub>

```ts
interface FieldLook {
  /** Overall strength, 0..1. */
  amp: number
  /** Strength left deep inside the workspace, 0..1 (the quiet zone behind the writer's work). */
  quiet: number
  /** Multiplier on elapsed time (lower = slower; 0 = frozen). */
  timeScale: number
  /** Random rings and pulses of its own (reactions to Lunaris and typing show either way). */
  events: boolean
  /** Frames per second cap; 0 = one still frame. */
  fps: number
}
```

How a field moves at one effects level.

### `FieldLooks` <sub>type</sub>

```ts
type FieldLooks = Record<'full' | 'calm' | 'static', FieldLook>
```

A field's looks at the three levels that draw anything.

### `STANDARD_LOOKS` <sub>const</sub>

```ts
const STANDARD_LOOKS: FieldLooks
```

Calm is slower and eventless; Still is one frame. The usual looks, for fields that need nothing else.

### `SHADER_FIELD_UNIFORMS` <sub>const</sub>

```ts
const SHADER_FIELD_UNIFORMS
```

What the loop sets; a shader for it declares exactly these (a test checks each one).

### `FLARES` <sub>const</sub>

```ts
const FLARES = 5
```

Typing flares kept at once (`u_flares[i]` = x, y, age in s; age ≥ 999 = none).

### `RINGS` <sub>const</sub>

```ts
const RINGS = 4
```

Rings kept at once (`u_rings[i]` = x, y, age in s, strength 0..1; strength 0 = none).

### `PULSES` <sub>const</sub>

```ts
const PULSES = 3
```

Pulses kept at once (`u_pulses[i]` = x, y, age in s, angle; age ≥ 999 = none).

### `FLARE_LIFE` <sub>const</sub>

```ts
const FLARE_LIFE = 0.8
```

How long a typing flare lasts, s (shaders fade it over this; common.glsl repeats these).

### `RING_LIFE` <sub>const</sub>

```ts
const RING_LIFE = 2.5
```

How long a ring lasts, s.

### `PULSE_LIFE` <sub>const</sub>

```ts
const PULSE_LIFE = 1.2
```

How long a pulse lasts, s.

### `FieldFrame` <sub>interface</sub>

```ts
interface FieldFrame {
  /** Seconds since the last frame (0 for a still frame). */
  dt: number
  /** Canvas size, px, and the render scale (CSS px × scale = canvas px). */
  width: number
  height: number
  scale: number
  /** The panels in CSS px (binder, workspace, Lunaris; null = absent). */
  panels: readonly (PanelRect | null)[]
  /** The sky, once BackgroundLayer has sent it. */
  sky: SkyFrame | null
  /** The skin's field colors (twilight included, which the shared uniforms leave out). */
  colors: FieldColors
  /** Seconds since the newest pulse (Infinity if none yet): Lunaris thinking sends one every 1.8 s. */
  sincePulse: number
}
```

What a field's own uniforms are worked out from, each frame.

### `FieldExtras` <sub>interface</sub>

```ts
interface FieldExtras {
  names: readonly string[]
  /** Called before every draw; set each uniform with `gl.uniform…(loc(name), …)`. */
  set(gl: WebGL2RenderingContext, loc: (name: string) => WebGLUniformLocation | null, frame: FieldFrame): void
}
```

A field's own uniforms, beyond the shared ones: their names (declared in its shader) and how to set them.

### `ShaderFieldSpec` <sub>interface</sub>

```ts
interface ShaderFieldSpec {
  name: string
  frag: string
  looks: FieldLooks
  extras?: FieldExtras
}
```

What makes one field: its name (for errors), shader, looks, and any uniforms of its own.

### `createShaderField` <sub>function</sub>

```ts
function createShaderField(canvas: HTMLCanvasElement, spec: ShaderFieldSpec): FieldRenderer | null
```

Start a field on a canvas.
- **Returns:** the controller, or null if WebGL2 isn't available or the shader
  fails (the caller then shows the skin's CSS fallback).

---

## src/ui/color/ColorField.tsx

[Source](../src/ui/color/ColorField.tsx)

### `ColorField` <sub>component</sub>

```ts
function ColorField({ label, value, onChange, alpha = true, startOpen = false }: ColorFieldProps)
```

A color: a swatch and its value as text, and under them, when open, a
themed picker (saturation and brightness square, hue, transparency).
Replaces the native color input, which opens an unthemed system window.

---

## src/ui/comfort/ComfortPanel.tsx

[Source](../src/ui/comfort/ComfortPanel.tsx)

### `ComfortPanel` <sub>component</sub>

```ts
function ComfortPanel()
```

Reading comfort in Settings → Appearance: how the page's text is set, with a
sample paragraph set the way the page will be. Changes apply at once. (The
interface's own size is InterfaceSize.)

---

## src/ui/comfort/InterfaceSize.tsx

[Source](../src/ui/comfort/InterfaceSize.tsx)

### `InterfaceSize` <sub>component</sub>

```ts
function InterfaceSize()
```

How big the whole interface is: a row of sizes, applied at once. In Settings → Appearance and the first run.

---

## src/ui/comfort/comfort.ts

[Source](../src/ui/comfort/comfort.ts)

### `ComfortPrefs` <sub>interface</sub>

```ts
interface ComfortPrefs {
  /** The whole interface, as a share of normal (scales everything sized in rem). */
  uiScale: number
  /** The page's text, as a share of normal, on top of the interface size. */
  pageScale: number
  /** Line height of the page's text. */
  lineHeight: number
  /** Extra space between letters (em); word spacing grows with it. */
  letterSpacing: number
  /** How wide the page's text runs (CSS px). */
  pageWidth: number
}
```

The writer's reading-comfort choices.

### `COMFORT_DEFAULTS` <sub>const</sub>

```ts
const COMFORT_DEFAULTS: ComfortPrefs = { uiScale: 1, pageScale: 1, lineHeight: 1.75, letterSpacing: 0, pageWidth: 720 }
```

Normal settings: the page as it has always been.

### `ComfortStep` <sub>interface</sub>

```ts
interface ComfortStep {
  value: number
  label: string
}
```

A choice for one setting.

### `COMFORT_STEPS` <sub>const</sub>

```ts
const COMFORT_STEPS: Record<keyof ComfortPrefs, ComfortStep[]>
```

The steps each setting offers.

### `readComfort` <sub>function</sub>

```ts
function readComfort(v: unknown): ComfortPrefs
```

Saved choices, each falling back to normal when missing or not one of its steps.

### `comfortStyle` <sub>function</sub>

```ts
function comfortStyle(c: ComfortPrefs): Record<string, string>
```

The CSS a set of choices comes to: the root font size and the page's variables.

### `applyComfort` <sub>function</sub>

```ts
function applyComfort(c: ComfortPrefs, root: HTMLElement = document.documentElement)
```

Apply choices to an element (normally <html>).

---

## src/ui/crop/CropDialog.tsx

[Source](../src/ui/crop/CropDialog.tsx)

### `CropDialog` <sub>component</sub>

```ts
function CropDialog()
```

Frames an image for a card (see `cropImage`). Mounted once by UiLayers.

---

## src/ui/crop/cropStore.ts

[Source](../src/ui/crop/cropStore.ts)

### `CropRequest` <sub>interface</sub>

```ts
interface CropRequest {
  id: number
  /** The picked image (a data URL). */
  src: string
  shape: CardShape
  title: string
  resolve: (dataUrl: string | null) => void
}
```

A pending crop, with the promise resolver that answers it.

### `useCropStore` <sub>const</sub>

```ts
const useCropStore = create<{ request: CropRequest | null }>()(() => ({ request: null }))
```

The pending crop, if any. Rendered by CropDialog.

### `cropImage` <sub>function</sub>

```ts
function cropImage(src: string, shape: CardShape, title: string): Promise<string | null>
```

Let the writer frame an image for a card: drag to position, scroll to zoom,
with the card's own shape shown. Resolves to the cropped image (WebP data
URL: 512 px square, or 1200 x 300 for a chapter `strip`), or null if cancelled.

@example const face = await cropImage(dataUrl, 'circle', 'Frame Mira')

---

## src/ui/crop/shapes.ts

[Source](../src/ui/crop/shapes.ts)

The shapes card faces are cut to, defined once for both the cards (as CSS
`clip-path`) and the crop dialog's mask (as an SVG path on a 100 x 100
box), so what the writer crops is exactly what the card shows.

### `CardShape` <sub>type</sub>

```ts
type CardShape = FaceShape | 'strip'
```

A face shape. `strip` is a chapter card's wide banner.

### `SHAPES` <sub>const</sub>

```ts
const SHAPES: Record<CardShape, ShapeDef>
```

Every shape's CSS and SVG outlines.

### `shapeAspect` <sub>function</sub>

```ts
function shapeAspect(shape: CardShape): number
```

Width over height of a shape's frame.

---

## src/ui/datepicker/DatePicker.tsx

[Source](../src/ui/datepicker/DatePicker.tsx)

### `DatePicker` <sub>component</sub>

```ts
function DatePicker({ value, onChange, placeholder = 'Pick a date', ariaLabel, min, clearable = true, className }: DatePickerProps)
```

Themed replacement for `<input type="date">`: a button showing the date and
a calendar popup. Keyboard: arrows move by day/week, PageUp/PageDown by
month (with Shift, by year), Home/End to the week's ends, Enter picks,
Esc closes. The week starts on the locale's first day.

---

## src/ui/datepicker/calendar.ts

[Source](../src/ui/datepicker/calendar.ts)

### `DayString` <sub>type</sub>

```ts
type DayString = string
```

A local calendar day as `YYYY-MM-DD`.

### `toDay` <sub>function</sub>

```ts
function toDay(date: Date): DayString
```

`date` (local) as `YYYY-MM-DD`.

### `fromDay` <sub>function</sub>

```ts
function fromDay(day: string): Date | null
```

Local midnight of a `YYYY-MM-DD` day, or null if it isn't a real date.

### `shiftDays` <sub>function</sub>

```ts
function shiftDays(day: DayString, n: number): DayString
```

The day `n` days after `day` (negative for before).

### `shiftMonths` <sub>function</sub>

```ts
function shiftMonths(day: DayString, n: number): DayString
```

The same day `n` months later, clamped to the month's last day
(Jan 31 + 1 month = Feb 28 or 29).

### `GridDay` <sub>interface</sub>

```ts
interface GridDay {
  day: DayString
  /** False for the leading/trailing days from neighbouring months. */
  inMonth: boolean
}
```

One cell of a month grid.

### `monthGrid` <sub>function</sub>

```ts
function monthGrid(day: DayString, weekStart: number): GridDay[]
```

Six weeks of days covering the month of `day`, starting on `weekStart`
(0 = Sunday, 1 = Monday). Always 42 cells so the popup never changes height.

### `weekStartFor` <sub>function</sub>

```ts
function weekStartFor(locale: string): number
```

First day of the week for a locale (0 = Sunday, 1 = Monday), Sunday if unknown.

---

## src/ui/dialog/AskLayer.tsx

[Source](../src/ui/dialog/AskLayer.tsx)

### `AskLayer` <sub>component</sub>

```ts
function AskLayer()
```

Renders the pending askText / askConfirm request. Mounted once by UiLayers.

---

## src/ui/dialog/Dialog.tsx

[Source](../src/ui/dialog/Dialog.tsx)

### `Dialog` <sub>component</sub>

```ts
function Dialog({ title, onClose, children, actions, width = 420, initialFocus = 'field' }: DialogProps)
```

Themed modal. Escape or a backdrop click closes it; focus moves to the first
field and returns to where it was on close.

---

## src/ui/dialog/ask.ts

[Source](../src/ui/dialog/ask.ts)

### `ConfirmOptions` <sub>interface</sub>

```ts
interface ConfirmOptions {
  title: string
  message: string
  /** Optional bullet list under the message (e.g. warnings). */
  details?: string[]
  confirmLabel?: string
  /** Cancel button text; `null` hides it (message-only dialog). Default "Cancel". */
  cancelLabel?: string | null
  /** Style the confirm button as destructive. */
  danger?: boolean
}
```

Options shared by askConfirm and showMessage.

### `AskRequest` <sub>type</sub>

```ts
type AskRequest = { id: number } & (
  | { kind: 'text'; title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string; resolve: (v: string | null) => void }
  | ({ kind: 'confirm'; resolve: (v: boolean) => void } & ConfirmOptions)
)
```

A pending ask, with the promise resolver that answers it.

### `useAskStore` <sub>const</sub>

```ts
const useAskStore
```

The pending ask request, if any. Rendered by AskLayer; `hosted` while it's mounted.

### `canAsk` <sub>function</sub>

```ts
const canAsk = () => …
```

Whether an ask can be shown now (false when the app has crashed and AskLayer is gone).

### `askText` <sub>function</sub>

```ts
function askText(opts: { title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string })
```

Themed `prompt()`. Resolves to the trimmed text, or null if cancelled or empty.

@example const name = await askText({ title: 'Add field', label: 'Field name' })

### `askConfirm` <sub>function</sub>

```ts
function askConfirm(opts: ConfirmOptions)
```

Themed `confirm()`. Resolves true if confirmed. Set `danger` for destructive actions.

### `askDelete` <sub>function</sub>

```ts
function askDelete(opts: ConfirmOptions): Promise<boolean>
```

Confirm a delete that undo can bring back (a chapter, an entry, a note).
Asks like `askConfirm`, unless the writer turned "Ask before deleting" off
in Settings (preference `confirmDeletes`), when it says yes at once.
Deletes undo can't reverse (snapshots, companions) use `askConfirm`.

### `showMessage` <sub>function</sub>

```ts
async function showMessage(opts: { title: string; message: string; details?: string[] }): Promise<void>
```

Themed `alert()`: a message with a single OK button. Resolves when dismissed.

---

## src/ui/empty/EmptyState.tsx

[Source](../src/ui/empty/EmptyState.tsx)

### `EmptyAction` <sub>type</sub>

```ts
type EmptyAction = {
  /** The button's words ("Add the first chapter"). */
  label: string
  onClick: () => void
}
```

The one thing an empty state offers to do.

### `EmptyState` <sub>component</sub>

```ts
function EmptyState({ title, children, action, compact = false }: { title: string; children?: ReactNode; action?: EmptyAction; compact?: boolean })
```

What a view shows when there's nothing in it yet: a short title, a line
saying what will be here, and at most one action. Quiet by design (no
illustration); skins may give it a mark (Selene: tonight's moon).
`compact` is for small spaces such as a chart or a list inside a panel.

---

## src/ui/files/FileBrowser.tsx

[Source](../src/ui/files/FileBrowser.tsx)

### `FileBrowser` <sub>component</sub>

```ts
function FileBrowser()
```

The themed file browser, when one is open (see `browseForFile`, `browseForFolder`, `browseForSave`). Mounted once in UiLayers.

---

## src/ui/files/fileBrowserStore.ts

[Source](../src/ui/files/fileBrowserStore.ts)

### `BrowsedFile` <sub>interface</sub>

```ts
interface BrowsedFile {
  name: string
  path: string
  bytes: Uint8Array
}
```

A chosen file. `path` is empty when it came from the browser preview's file input.

### `BrowseRequest` <sub>interface</sub>

```ts
interface BrowseRequest extends BrowseCommon {
  /** Extensions without the dot; other files are hidden (and counted). */
  extensions: readonly string[]
  /** For the system-dialog fallback's type filter, e.g. "Manuscripts". */
  filterName: string
  /**
   * A line about the chosen file under the list, e.g. "84,210 words · 32
   * chapters". Throwing says the file can't be used (its message is shown and
   * Open stays off).
   */
  describe?: (file: BrowsedFile) => string | Promise<string>
}
```

Opening a file (Import).

### `FolderNote` <sub>interface</sub>

```ts
interface FolderNote {
  /** Shown beside the folder's name, e.g. "The Ember Lantern · 3 chapters". */
  text: string
}
```

What a folder is, for the list: a mark on its row.

### `FolderBrowseRequest` <sub>interface</sub>

```ts
interface FolderBrowseRequest extends BrowseCommon {
  /**
   * What a folder holds, read without opening it: a note marks its row (with
   * a book), null leaves it plain. Called for each folder in the list.
   */
  describeFolder?: (path: string) => Promise<FolderNote | null>
  /**
   * Why this folder can't be chosen (Choose stays off and says so), or null.
   * `note` is what describeFolder said about it.
   */
  check?: (path: string, note: FolderNote | null) => string | null
  /** Marked folders are what's being looked for: double-click chooses one rather than going in. */
  chooseMarked?: boolean
}
```

Choosing a folder (New project, Open, Save as).

### `SaveBrowseRequest` <sub>interface</sub>

```ts
interface SaveBrowseRequest extends BrowseCommon {
  /** The suggested name, with or without its extension. */
  fileName: string
  /** Without the dot, e.g. "docx". Added to the name when it's missing. */
  extension: string
  /** The file type, e.g. "Word document". */
  filterName: string
}
```

Saving a file (exports).

### `OpenBrowse` <sub>type</sub>

```ts
type OpenBrowse =
  | (BrowseRequest & { kind: 'file'; resolve: (file: BrowsedFile | null) => void })
  | (FolderBrowseRequest & { kind: 'folder'; resolve: (path: string | null) => void })
  | (SaveBrowseRequest & { kind: 'save'; resolve: (path: string | null) => void })
```

The open browser's request, by kind, with what it answers with.

### `useFileBrowserStore` <sub>const</sub>

```ts
const useFileBrowserStore
```

The open file browser, if any (FileBrowser.tsx renders it).

### `browseForFile` <sub>function</sub>

```ts
function browseForFile(req: BrowseRequest): Promise<BrowsedFile | null>
```

Choose a file with Inkwell's own themed browser: usual places, breadcrumbs,
only the files that fit, and a preview of the chosen one. In the browser
preview (no folders to list) it's the file input instead.
- **Returns:** the file, or null if cancelled.

### `browseForFolder` <sub>function</sub>

```ts
function browseForFolder(req: FolderBrowseRequest): Promise<string | null>
```

Choose a folder with the themed browser, with New folder, and project
folders marked (see `describeFolder`). Inkwell may then read and write in
it (as the OS dialog allows what it picks). Desktop only.
- **Returns:** the folder's path, or null if cancelled.

### `browseForSave` <sub>function</sub>

```ts
function browseForSave(req: SaveBrowseRequest): Promise<string | null>
```

Choose where to save a file with the themed browser: a folder and a name,
asking before it replaces a file. Inkwell may then write it. Desktop only.
- **Returns:** the file's path, or null if cancelled.

---

## src/ui/files/saveFile.ts

[Source](../src/ui/files/saveFile.ts)

### `saveFile` <sub>function</sub>

```ts
async function saveFile(req: SaveFileRequest): Promise<string | null>
```

Ask where to save (Inkwell's own browser, asking before it replaces a
file), then write the file. In the browser preview, a download.

- **Returns:** Where it was saved (a path, or the file name for browser
  downloads), or null if the writer cancelled.

---

## src/ui/fonts/FontsPanel.tsx

[Source](../src/ui/fonts/FontsPanel.tsx)

### `FontsPanel` <sub>component</sub>

```ts
function FontsPanel()
```

Choose a font for each role (interface, headings, manuscript), with a live
sample. "Skin default" follows whatever the current skin picks.
Changes apply immediately and are saved in preferences. Shown in Settings.

---

## src/ui/fonts/fonts.ts

[Source](../src/ui/fonts/fonts.ts)

### `FontRole` <sub>type</sub>

```ts
type FontRole = 'ui' | 'display' | 'manuscript'
```

Where a font is used.

### `FONT_ROLE_VARIABLE` <sub>const</sub>

```ts
const FONT_ROLE_VARIABLE: Record<FontRole, string>
```

The CSS variable each role writes. (`--font-serif` is the manuscript's, kept for existing CSS.)

### `FONT_ROLE_LABEL` <sub>const</sub>

```ts
const FONT_ROLE_LABEL: Record<FontRole, string>
```

Labels for each role, for settings.

### `FontOption` <sub>interface</sub>

```ts
interface FontOption {
  id: string
  label: string
  /** CSS font-family value, with fallbacks. */
  family: string
  /** A word to describe it in the picker. */
  style: 'sans' | 'techno' | 'serif' | 'engraved' | 'mono' | 'readable'
  /** Loads the font's files (CSS @font-face from fontsource). Absent for system fonts. */
  load?: () => Promise<unknown>
}
```

A font the writer can choose.

### `FONTS` <sub>const</sub>

```ts
const FONTS: FontOption[]
```

Every font on offer, system ones first.

### `findFont` <sub>function</sub>

```ts
function findFont(id: string | undefined): FontOption | undefined
```

A font by id, or undefined if unknown (e.g. from an older version's saved prefs).

### `loadFont` <sub>function</sub>

```ts
function loadFont(font: FontOption): Promise<unknown>
```

Load a font's files once. Failures are logged and the fallback fonts show instead.

### `resolveFonts` <sub>function</sub>

```ts
function resolveFonts(skinDefaults: Record<FontRole, string>, overrides: Partial<Record<FontRole, string>>): Record<FontRole, FontOption>
```

The font in effect for each role: the writer's choice if set (and known),
else the skin's default, else a system font.

### `applyFonts` <sub>function</sub>

```ts
function applyFonts(fonts: Record<FontRole, FontOption>, root: HTMLElement = document.documentElement)
```

Write the resolved fonts to their CSS variables and start loading them.

---

## src/ui/icons/Icon.tsx

[Source](../src/ui/icons/Icon.tsx)

### `IconName` <sub>type</sub>

```ts
type IconName = keyof typeof PATHS
```

The icons on offer.

### `Icon` <sub>component</sub>

```ts
function Icon({ name, size = 18 }: { name: IconName; size?: number })
```

One of Inkwell's line icons, sized by `size` (CSS px) and colored by the text color.

---

## src/ui/keys/areas.ts

[Source](../src/ui/keys/areas.ts)

### `AREA_ATTR` <sub>const</sub>

```ts
const AREA_ATTR = 'data-area'
```

Marks an area. Its value names it for the code; the landmark's own label is what's read out.

### `stepArea` <sub>function</sub>

```ts
function stepArea(count: number, current: number, step: 1 | -1): number
```

The next area from where the keyboard is: `step` 1 for forward, -1 for
back, wrapping round. Outside every area, forward is the first.
- **Returns:** The index to move to, or -1 when there are no areas.

### `moveToArea` <sub>function</sub>

```ts
function moveToArea(step: 1 | -1, root: ParentNode = document): boolean
```

Move the keyboard to the next (`1`) or previous (`-1`) area that has
somewhere to land.
- **Returns:** false when there's nowhere to go (no areas shown).

### `trackAreaFocus` <sub>function</sub>

```ts
function trackAreaFocus(): () => void
```

Start remembering where the keyboard is in each area. Returns a function that stops it.

---

## src/ui/keys/keymap.ts

[Source](../src/ui/keys/keymap.ts)

### `KeyGroup` <sub>type</sub>

```ts
type KeyGroup = 'Project' | 'Views' | 'Canvas' | 'Writing' | 'Search' | 'Lunaris' | 'App'
```

Where a command belongs in the shortcut guide.

### `KeyCommand` <sub>interface</sub>

```ts
interface KeyCommand {
  id: CommandId
  label: string
  group: KeyGroup
  /** The default combo, or null for none. */
  defaultKeys: string | null
  /** When it works, if not everywhere ("Writing view"). */
  when?: string
}
```

A rebindable command.

### `CommandId` <sub>type</sub>

```ts
type CommandId = …
```

Every rebindable command's id.

### `KEY_COMMANDS` <sub>const</sub>

```ts
const KEY_COMMANDS: readonly KeyCommand[]
```

The rebindable commands, in guide order.

### `keyCommand` <sub>function</sub>

```ts
function keyCommand(id: CommandId): KeyCommand
```

A command's definition.

### `FIXED_KEYS` <sub>const</sub>

```ts
const FIXED_KEYS: readonly { keys: string; label: string; group: string }[]
```

Shortcuts that belong to the editor or the system: shown in the guide, not rebindable.

### `CAMERA_KEYS` <sub>const</sub>

```ts
const CAMERA_KEYS: readonly { keys: string[]; label: string }[]
```

Moving around the canvas (see features/canvas/cameraKeys.ts): plain keys,
so they can't be rebound; Settings turns them off (preference `canvasKeys`).

### `needsModifier` <sub>function</sub>

```ts
function needsModifier(combo: string): boolean
```

A combo with no Ctrl or Alt (other than F1-F12) would fire while the writer
types, and swallow the key: such combos can't be bound.

### `takenBy` <sub>function</sub>

```ts
function takenBy(combo: string): string | undefined
```

What the editor or system does with a combo already, if anything.

### `comboFromEvent` <sub>function</sub>

```ts
function comboFromEvent(e: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>): string | null
```

The combo a key press makes, or null for a lone modifier. Letters come from
the key itself (so they follow the keyboard layout); digits from the key's
position, because Shift turns them into symbols.

### `normalizeCombo` <sub>function</sub>

```ts
function normalizeCombo(combo: string): string
```

Writes a combo the standard way ("shift+ctrl+e" → "Ctrl+Shift+E").

### `formatCombo` <sub>function</sub>

```ts
function formatCombo(combo: string): string
```

A combo for people: "Alt+ArrowUp" → "Alt+↑".

### `KeyOverrides` <sub>type</sub>

```ts
type KeyOverrides = Partial<Record<CommandId, string | null>>
```

The writer's overrides: a combo, or null to leave the command unbound.

### `effectiveBindings` <sub>function</sub>

```ts
function effectiveBindings(overrides: KeyOverrides): Record<CommandId, string | null>
```

Each command's combo after the writer's overrides (null = unbound).

### `commandForCombo` <sub>function</sub>

```ts
function commandForCombo(combo: string, bindings: Record<CommandId, string | null>): CommandId | undefined
```

The command a combo runs, if any.

### `conflictsFor` <sub>function</sub>

```ts
function conflictsFor(id: CommandId, combo: string, bindings: Record<CommandId, string | null>): CommandId[]
```

Other commands already on `combo`, which binding it to `id` would take it from.

### `readOverrides` <sub>function</sub>

```ts
function readOverrides(v: unknown): KeyOverrides
```

Saved overrides, keeping only known commands with a combo string or null.

---

## src/ui/keys/useKeys.ts

[Source](../src/ui/keys/useKeys.ts)

### `bindingFor` <sub>function</sub>

```ts
function bindingFor(id: CommandId): string | null
```

A command's current combo, raw ("Alt+ArrowUp"), or null if unbound. Not reactive.

### `keysFor` <sub>function</sub>

```ts
function keysFor(id: CommandId): string | undefined
```

A command's current shortcut for hints ("Alt+↑"), or undefined if unbound. Not reactive: for menus built on open.

### `useKeys` <sub>function</sub>

```ts
function useKeys(id: CommandId): string | undefined
```

A command's current shortcut for hints, kept up to date as the writer rebinds.

---

## src/ui/menu/MenuLayer.tsx

[Source](../src/ui/menu/MenuLayer.tsx)

### `MenuLayer` <sub>component</sub>

```ts
function MenuLayer()
```

Renders whichever menu is open. Mounted once by UiLayers.

---

## src/ui/menu/menuStore.ts

[Source](../src/ui/menu/menuStore.ts)

### `MenuEntry` <sub>type</sub>

```ts
type MenuEntry =
  | {
      kind?: 'item'
      label: string
      /** Shortcut hint shown on the right, e.g. "Ctrl+K". */
      keys?: string
      /** A glyph or small element before the label (a kind's color swatch, say). */
      icon?: ReactNode
      /** Shows a check mark (toggles, radio-style choices). */
      checked?: boolean
      disabled?: boolean
      danger?: boolean
      onSelect: () => void
    }
  | { kind: 'separator' }
  | { kind: 'heading'; label: string }
  /** A line that opens more lines beside it. For the menu bar's longer menus; right-click menus stay flat. */
  | Submenu
```

One row in a menu: an action, a separator, or a small section heading.

### `Submenu` <sub>interface</sub>

```ts
interface Submenu {
  kind: 'submenu'
  label: string
  icon?: ReactNode
  entries: MenuEntry[]
}
```

A named group of entries that opens beside its line.

### `MenuItem` <sub>type</sub>

```ts
type MenuItem = Extract<MenuEntry, { onSelect: () => void }>
```

Just the clickable entries of MenuEntry.

### `MenuAnchor` <sub>type</sub>

```ts
type MenuAnchor =
  | { type: 'point'; x: number; y: number }
  /** Drop below (or above) an element, e.g. a button or select. */
  | { type: 'rect'; rect: DOMRect; matchWidth?: boolean }
```

Where a menu opens: at the pointer (context menus) or under an element (buttons, selects).

### `useMenuStore` <sub>const</sub>

```ts
const useMenuStore
```

The open menu, if any. Only one menu is open at a time.

### `flatEntries` <sub>function</sub>

```ts
function flatEntries(entries: readonly MenuEntry[]): MenuEntry[]
```

Every entry, those in submenus too, as one list (the command palette's).

### `contextMenuAnchor` <sub>function</sub>

```ts
function contextMenuAnchor(point: { x: number; y: number }, target: Element | null): MenuAnchor
```

Where a context menu opens: at the pointer, or, opened from the keyboard
(the context menu key, Shift+F10), under what has focus. A right-click is
always over the element it lands on; a point that isn't (often 0,0) came
from the keyboard.

### `openContextMenu` <sub>function</sub>

```ts
function openContextMenu(e: ReactMouseEvent | MouseEvent, entries: MenuEntry[])
```

Open a themed menu at the pointer (or under the focused element, from the
keyboard) and suppress the native one.
@example <li onContextMenu={(e) => openContextMenu(e, [{ label: 'Rename', onSelect }])} />

### `openMenuBelow` <sub>function</sub>

```ts
function openMenuBelow(el: Element, entries: MenuEntry[], matchWidth = false)
```

Open a menu under an element (menu buttons, selects). Calling it again for
the same element closes the menu.
- `matchWidth`: Make the menu at least as wide as the element.

### `openMenuAt` <sub>function</sub>

```ts
function openMenuAt(x: number, y: number, entries: MenuEntry[])
```

Open a menu at a screen point. For menus whose entries arrive asynchronously:
call `e.preventDefault()` in the handler, build the entries, then call this.

### `ContributionPlacement` <sub>type</sub>

```ts
type ContributionPlacement = 'top' | 'bottom'
```

Where contributed entries go: above the owner's own entries, or below them (default).

### `contributeToMenu` <sub>function</sub>

```ts
function contributeToMenu<C>(slot: string, fn: Contributor<C>, placement: ContributionPlacement = 'bottom', key?: string): () => void
```

Add entries to a named menu slot owned by another feature.

- `slot`: e.g. `'editor'` (manuscript right-click menu).
- `fn`: Builds entries from the slot's context each time the menu opens.
  May be async (e.g. spelling suggestions); return `[]` to add nothing.
- `placement`: `'top'` puts the group above the owner's entries.
- `key`: Names the contribution. Registering the same key again replaces
  it instead of adding a second copy, so a module that runs twice (hot reload
  during development) never duplicates its menu section. Give every
  module-level contribution one.
- **Returns:** An unregister function.

### `collectMenuContributions` <sub>function</sub>

```ts
async function collectMenuContributions<C>(
  slot: string,
  ctx: C,
  timeoutMs = 800,
): Promise<{ top: MenuEntry[]; bottom: MenuEntry[] }>
```

Collect every contribution for a slot. The menu's owner calls this while
building its menu and places `top` before and `bottom` after its own entries.
Each group is separated; a contributor that throws or takes longer than
`timeoutMs` is left out rather than holding the menu up.

---

## src/ui/pick/SearchPick.tsx

[Source](../src/ui/pick/SearchPick.tsx)

### `PickOption` <sub>interface</sub>

```ts
interface PickOption {
  /** Unique among the options offered together. */
  id: string
  label: string
  /** Quiet words after the label: what it is, or why it can't be picked. */
  hint?: string
  icon?: ReactNode
  disabled?: boolean
  /** What picking it does. The field closes afterwards. */
  onPick: () => void
}
```

One thing to pick in a SearchPick.

### `PickGroup` <sub>interface</sub>

```ts
interface PickGroup {
  heading?: string
  options: PickOption[]
}
```

Options that belong together, under a heading if it needs one.

### `SearchPick` <sub>component</sub>

```ts
function SearchPick({ label, tip, className = '', open, onOpenChange, ...field }: SearchPickProps)
```

A button that turns into a search field: type to narrow a list, pick from
it, or make what isn't there (offer that as an option too). For choices too
long for a `Select`, or that can grow.

Arrows move, Enter picks, Escape puts the button back. The best match is
ready to pick as soon as something is typed (unless it can't be picked: the
next best is somebody else); until then nothing is, so Enter on an empty
field just closes it. The keyboard goes back to the
button afterwards, unless picking moved it somewhere better.

---

## src/ui/pick/placeList.ts

[Source](../src/ui/pick/placeList.ts)

### `ListSpot` <sub>interface</sub>

```ts
interface ListSpot {
  left: number
  width: number
  /** Set when the list hangs below the field. */
  top?: number
  /** Set when it stands above it instead (distance from the window's bottom edge). */
  bottom?: number
  maxHeight: number
}
```

Where a list drops from its field, in window pixels.

### `placeList` <sub>function</sub>

```ts
function placeList(field: { left: number; top: number; bottom: number; width: number }, viewport: { w: number; h: number }): ListSpot
```

Where to put a search field's list: under the field, or above it when
there's little room below. Decided by the room there is rather than by how
long the list is, so it doesn't jump from side to side as typing narrows it.

---

## src/ui/prefs/prefsStore.ts

[Source](../src/ui/prefs/prefsStore.ts)

### `EffectsLevel` <sub>type</sub>

```ts
type EffectsLevel = 'full' | 'calm' | 'static' | 'off'
```

How much the animated background moves.
- `full`: everything, including events and reactions.
- `calm`: slow breathing only, no random events.
- `static`: one still frame (also forced by the OS "reduce motion" setting).
- `off`: no shader at all; a plain background from the skin's colors.

### `effectiveEffects` <sub>function</sub>

```ts
function effectiveEffects(chosen: EffectsLevel, reducedMotion: boolean, animateAnyway = false): EffectsLevel
```

The effects level actually used: the writer's choice, except that the OS
"reduce motion" setting (Windows: Animation effects off) turns anything
moving into a still frame, unless the writer chose to animate anyway.

### `systemReducesMotion` <sub>function</sub>

```ts
function systemReducesMotion(): boolean
```

Whether the OS asks apps to reduce motion right now.

### `SkyLocationPref` <sub>type</sub>

```ts
type SkyLocationPref = { kind: 'timezone' } | { kind: 'place'; zone: string } | { kind: 'coords'; lat: number; lon: number }
```

Where the sky is seen from (Selene's sun and moon). Stays on this machine:
nothing is looked up or sent anywhere.
- `timezone`: the principal city of the system's time zone (the default).
- `place`: a time zone's city the writer picked (see ui/sky/places.ts).
- `coords`: latitude and longitude the writer typed.

### `Prefs` <sub>interface</sub>

```ts
interface Prefs { …
```

Appearance preferences. Saved per machine, never in a project.

### `SmallLunarisFeet` <sub>type</sub>

```ts
type SmallLunarisFeet = 'socks' | 'bare' | 'either'
```

Small Lunaris's feet: paw socks, bare, or one or the other by the day.

### `SmallLunarisSpot` <sub>interface</sub>

```ts
interface SmallLunarisSpot {
  side: 'left' | 'right'
  x: number
  up: number
}
```

A place in the window: px from one side, and up from the bottom.

### `TypographyPrefs` <sub>interface</sub>

```ts
interface TypographyPrefs {
  /** "Straight" quotes become “curly” ones. */
  quotes: boolean
  /** Two hyphens become an em dash. */
  dashes: boolean
  /** Three dots become an ellipsis. */
  ellipses: boolean
  /** Arrows, ©, ½, ± and the like. */
  symbols: boolean
}
```

Which typography changes happen as you type.

### `ENTRY_PANEL` <sub>const</sub>

```ts
const ENTRY_PANEL = { usual: 320, least: 300, most: 720, shortest: 220 } as const
```

The entry panel's width beside the canvas, in px: as it comes, and as far as it can be dragged either way; and the least height it can have.

### `entryPanelWidth` <sub>function</sub>

```ts
function entryPanelWidth(px: unknown): number
```

A width the entry panel can have, nearest to the one given.

### `ProseNames` <sub>type</sub>

```ts
type ProseNames = 'off' | 'hover' | 'underline'
```

How visible codex names are in the prose.

### `DEFAULT_PREFS` <sub>const</sub>

```ts
const DEFAULT_PREFS: Prefs
```

Defaults for a first launch. The field is opt-in: Hexshield reads best with effects off.

### `readPrefs` <sub>function</sub>

```ts
function readPrefs(storage: Pick<Storage, 'getItem'>): Prefs
```

Read saved preferences, tolerating anything malformed, and carry over the
skin chosen before preferences existed (`inkwell:theme`).

### `prefsToSave` <sub>function</sub>

```ts
function prefsToSave(p: Prefs): Prefs
```

Just the saved fields of the store's state (not its methods). Typed as a
whole `Prefs`, so a new preference can't be forgotten here: leaving one
out is a type error.

### `usePrefsStore` <sub>const</sub>

```ts
const usePrefsStore
```

Appearance preferences: skin, background effects, Lunaris reactions and
fonts. The future Settings dialog edits this store; until then the app menu does.

---

## src/ui/select/Select.tsx

[Source](../src/ui/select/Select.tsx)

### `SelectOption` <sub>interface</sub>

```ts
interface SelectOption<T extends string> {
  value: T
  label: string
}
```

One choice in a Select.

### `Select` <sub>component</sub>

```ts
function Select<T extends string>({
  value, options, onChange, placeholder = 'Choose…', ariaLabel, className, disabled,
}: SelectProps<T>)
```

Themed replacement for <select>; its popup is a MenuLayer menu.

---

## src/ui/settings/settingsStore.ts

[Source](../src/ui/settings/settingsStore.ts)

### `SettingsSection` <sub>type</sub>

```ts
type SettingsSection = 'appearance' | 'companion' | 'model' | 'sky' | 'writing' | 'shortcuts' | 'updates'
```

The Settings dialog's sections.

### `useSettingsStore` <sub>const</sub>

```ts
const useSettingsStore
```

Whether Settings is open, and at which section. Opened from the app menu, Ctrl+, and Ctrl+/.

---

## src/ui/sky/MoonPhase.tsx

[Source](../src/ui/sky/MoonPhase.tsx)

### `MoonPhase` <sub>component</sub>

```ts
function MoonPhase({ size = 16, phase: override }: { size?: number; phase?: number })
```

A small moon at the sky's current phase (the title bar's sigil), turned the
way the real one is. The dark part is a faint disc, so even a new moon reads
as a moon.

---

## src/ui/sky/SkyLocationPanel.tsx

[Source](../src/ui/sky/SkyLocationPanel.tsx)

### `SkyLocationPanel` <sub>component</sub>

```ts
function SkyLocationPanel()
```

Where Selene's sky is seen from: the system time zone's city (default), a
city picked from the bundled list, or typed coordinates. Shows today's
sunrise, sunset, moonrise and moonset there, so the writer can check it
against their own sky. Nothing leaves the machine. Shown in Settings.

---

## src/ui/sky/astronomy.ts

[Source](../src/ui/sky/astronomy.ts)

The real sky over a place: where the sun and moon are, the moon's phase and
which way its lit side faces, from suncalc (offline formulas, accurate to a
fraction of a degree, far finer than the screen needs).

The screen is a window facing the equator: south from the northern
hemisphere (east on the left), north from the southern (east on the right),
so the moon crosses it the way it crosses the writer's own sky.

### `MoonArc` <sub>interface</sub>

```ts
interface MoonArc {
  /** Across the window, 0 left .. 1 right (a little beyond while low in the far north or south). */
  progress: number
  /** Height, -1..1: 1 is 60° up or higher, 0 the horizon, below 0 down. */
  altitude: number
}
```

Where the moon (or the sun) is on its arc, in screen terms.

### `DayLight` <sub>interface</sub>

```ts
interface DayLight {
  /** Dawn or dusk: the sun from 8° above to 16° below the horizon, strongest from 2° to -6°. */
  twilight: number
  /** Daylight: the sun up, easing in over its first 10°. */
  day: number
  /** Where the sun is across the window (0 left .. 1 right; beyond = off to that side), for the glow. */
  sunX: number
}
```

The light in the sky, each 0..1 except `sunX`.

### `RealSky` <sub>interface</sub>

```ts
interface RealSky {
  /** 0 new … 0.5 full. */
  phase: number
  arc: MoonArc
  /** The sun on its own arc, in the same screen terms (Solaris shows it). */
  sun: MoonArc
  light: DayLight
  /**
   * Which way the lit side faces, as the zenith angle of the bright limb
   * (radians, anticlockwise from up): 3π/2 = lit on the right.
   */
  limb: number
  /**
   * Which way the moon's north pole points, as a zenith angle (radians,
   * anticlockwise from up): the face leans as the moon crosses the sky, and
   * hangs upside down in the south.
   */
  north: number
}
```

The sky at a place and moment.

### `acrossWindow` <sub>function</sub>

```ts
function acrossWindow(azimuth: number, lat: number): number
```

Across the window for an azimuth (suncalc: radians from south, west
positive). The window spans about 270°, so a body rising far to the north-
east still comes up just inside the left edge.

### `screenAltitude` <sub>function</sub>

```ts
function screenAltitude(altitude: number): number
```

The moon's (or sun's) height in screen terms: the horizon at 0, 60° and above at 1.

### `lightFor` <sub>function</sub>

```ts
function lightFor(sunAltitude: number, sunAzimuth: number, lat: number): DayLight
```

The sky's light for the sun's altitude (radians) and azimuth.

### `lunarAxis` <sub>function</sub>

```ts
function lunarAxis(now: Date): number
```

How far the moon's north leans from the sky's north (radians, anticlockwise):
its axis stands within 1.5° of the pole of its path round the sun, so the
lean is that path's slope where the moon is now (up to 23.4°).

### `realSky` <sub>function</sub>

```ts
function realSky(now: Date, place: SkyPlace): RealSky
```

The real sky over `place` at `now`.

### `defaultLimb` <sub>function</sub>

```ts
function defaultLimb(phase: number): number
```

The usual limb for a phase with no place: lit on the right while waxing, the left while waning.

### `RiseSet` <sub>interface</sub>

```ts
interface RiseSet {
  sunrise?: Date
  sunset?: Date
  moonrise?: Date
  moonset?: Date
}
```

Today's rise and set times over a place (missing when it doesn't rise or set that day).

### `riseAndSet` <sub>function</sub>

```ts
function riseAndSet(now: Date, place: SkyPlace): RiseSet
```

Sunrise, sunset, moonrise and moonset for the local day containing `now`.

---

## src/ui/sky/canvasView.ts

[Source](../src/ui/sky/canvasView.ts)

Where the canvas is looking (React Flow's viewport: pan in CSS px, zoom).
The canvas writes it as it moves; Moonfield reads it to shift its star
depths a little (parallax). Kept apart from the sky store so a pan doesn't
wake the sky's other readers.

### `CanvasView` <sub>interface</sub>

```ts
interface CanvasView {
  x: number
  y: number
  zoom: number
}
```

A canvas viewport.

### `useCanvasViewStore` <sub>const</sub>

```ts
const useCanvasViewStore
```

The canvas's current viewport (0, 0, 1 until a canvas reports one).

---

## src/ui/sky/location.ts

[Source](../src/ui/sky/location.ts)

Where the sky is seen from, resolved to coordinates. By default the system
time zone's principal city (good to within a few hundred km: sunrise and
moonrise to within about half an hour, and the right hemisphere); the
writer can pick a city or type coordinates. All offline: no location
services, nothing sent anywhere.

### `SkyPlace` <sub>interface</sub>

```ts
interface SkyPlace {
  lat: number
  lon: number
  /** For people: "Chicago, United States", "41.85°N, 87.65°W". */
  label: string
  /** The place's time zone, for showing its local times (absent for typed coordinates: the system's clock). */
  zone?: string
}
```

A resolved place to see the sky from.

### `systemTimeZone` <sub>function</sub>

```ts
function systemTimeZone(): string
```

The system's time zone (IANA name), or '' if unknown.

### `placeForZone` <sub>function</sub>

```ts
function placeForZone(zone: string): PlaceRow | undefined
```

The place row for a time zone (old names included), if it has one.

### `cityName` <sub>function</sub>

```ts
function cityName(row: PlaceRow): string
```

A place's city name: the zone's last part ("America/Argentina/Buenos_Aires" → "Buenos Aires").

### `placeLabel` <sub>function</sub>

```ts
function placeLabel(row: PlaceRow): string
```

"Chicago, United States".

### `coordsLabel` <sub>function</sub>

```ts
function coordsLabel(lat: number, lon: number): string
```

"41.85°N, 87.65°W".

### `resolveSkyPlace` <sub>function</sub>

```ts
function resolveSkyPlace(pref: SkyLocationPref, timeZone = systemTimeZone(), now = new Date()): SkyPlace
```

Coordinates for a sky location preference. A time zone with no city (such
as UTC) falls back to the longitude its offset implies, at mid-northern
latitude.

### `searchPlaces` <sub>function</sub>

```ts
function searchPlaces(query: string, limit = 50): PlaceRow[]
```

Places matching a search (city, country, zone or note), best first, at most `limit`.

---

## src/ui/sky/moonPath.ts

[Source](../src/ui/sky/moonPath.ts)

### `moonLitPath` <sub>function</sub>

```ts
function moonLitPath(phase: number, cx: number, cy: number, r: number): string
```

SVG path of the lit part of a moon disc at a phase (0 new, 0.5 full).
Waxing moons are lit on the right, waning on the left (northern sky).

The outline is half the disc on the lit side, closed by the terminator: an
ellipse whose width shrinks from a full half-disc (new/full) to a straight
line (quarters), bulging toward the lit side for a crescent and away from it
for a gibbous moon.

- **Returns:** '' for a new moon (nothing lit).

### `limbRotation` <sub>function</sub>

```ts
function limbRotation(phase: number, limb: number): number
```

How far to turn a `moonLitPath` drawing (degrees, clockwise) so its lit
side faces the bright limb: the path lights the right while waxing and the
left while waning; the real sky tips that (a crescent low at dusk is lit
from below, and the southern hemisphere sees it mirrored).

---

## src/ui/sky/moonlight.ts

[Source](../src/ui/sky/moonlight.ts)

Moonlight on the panels: each main panel learns which way the moon is
(`--moon-angle`, a CSS gradient angle) and the root learns how bright it is
(`--moonlight`: tonight's real phase, dimmed while the moon is down), where
(`--moon-x`/`--moon-y`, on its daily arc; `--moon-r`, its radius) and how visible (`--moon-up`, 0..1),
plus the time of day's light (`--twilight`, `--daylight`, 0..1). The sun gets
the same (`--sun-x`, `--sun-y`, `--sun-r`, `--sun-up`, and `--sun-angle` per
panel) for Solaris.
Skins that want lit edges or a moonglow read those variables; others ignore
them. Runs whatever the background effects level, so it works with effects off.

### `moonAngle` <sub>function</sub>

```ts
function moonAngle(panel: Box, moon: { x: number; y: number }): number
```

The CSS `linear-gradient` angle that points from the middle of `panel`
toward `moon` (0deg = up, 90deg = right), so a gradient ending in a bright
color lights the panel's side that faces the moon.

### `moonlightStrength` <sub>function</sub>

```ts
function moonlightStrength(phase: number, visibility = 1): number
```

Edge light strength: a little even at new moon, most at full; while the
moon is below the horizon, a quarter of that (starlight), so the panels
never go flat.

### `startMoonlight` <sub>function</sub>

```ts
function startMoonlight(): () => void
```

Keep the sky's clock running and the moonlight variables current: now, on resize, when the sky changes,
and on a slow poll for panels that appear or move (cheap: a few rect reads).
- **Returns:** a function that stops it.

---

## src/ui/sky/placement.ts

[Source](../src/ui/sky/placement.ts)

### `Box` <sub>interface</sub>

```ts
interface Box {
  x: number
  y: number
  w: number
  h: number
}
```

A rectangle in CSS pixels.

### `ArcPoint` <sub>interface</sub>

```ts
interface ArcPoint {
  progress: number
  altitude: number
}
```

Where the moon is on its arc (see `MoonArc` in astronomy.ts).

### `moonPlacement` <sub>function</sub>

```ts
function moonPlacement(workspace: Box | null, screen: { w: number; h: number }, arc?: ArcPoint): { x: number; y: number; r: number }
```

Where the moon sits, 14% of the workspace in radius (48 to 140 CSS px), or
of the screen without a workspace. (The writer preferred this size over a
smaller, tucked-in moon.)

Without `arc`: the top-right corner, where the canvas shows the sky. With
it: on its daily arc across the box, rising at the left, at that same
height when highest, and sinking toward the middle of the box as it sets on
the right. Below the horizon it keeps going down (and the caller fades it).

---

## src/ui/sky/places.ts

[Source](../src/ui/sky/places.ts)

### `PlaceRow` <sub>type</sub>

```ts
type PlaceRow = readonly [zone: string, country: string, lat: number, lon: number, note: string]
```

A time zone's place: [zone, country code, latitude, longitude, note].

### `PLACES` <sub>const</sub>

```ts
const PLACES: readonly PlaceRow[]
```

Every time zone's principal city (about 400).

### `ZONE_ALIASES` <sub>const</sub>

```ts
const ZONE_ALIASES: Readonly<Record<string, string>>
```

Old or alternative zone names, mapped to the zone in PLACES.

---

## src/ui/sky/sky.ts

[Source](../src/ui/sky/sky.ts)

The sky's state: the real moon's phase and place over the writer's location
(see astronomy.ts, location.ts), the light of the time of day, and how full
the sky is with today's writing. A clock here and the stats feature keep it current; the
title-bar moon, the moonlit panels and the Moonfield read it. Phase convention:
0 = new moon, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.

### `SYNODIC_DAYS` <sub>const</sub>

```ts
const SYNODIC_DAYS = 29.530588853
```

Days in a synodic month (new moon to new moon).

### `lunarPhase` <sub>function</sub>

```ts
function lunarPhase(date: Date): number
```

The real moon's phase at `date` (0 new … 0.5 full … back to 1).

### `illumination` <sub>function</sub>

```ts
function illumination(phase: number): number
```

How lit the disc is, 0..1, for a phase.

### `phaseName` <sub>function</sub>

```ts
function phaseName(phase: number): string
```

The phase's common name.

### `moonVisibility` <sub>function</sub>

```ts
function moonVisibility(altitude: number): number
```

How visible the moon is at a screen altitude: fades in just after rising, out just before setting.

### `skyPlace` <sub>function</sub>

```ts
function skyPlace(): SkyPlace
```

The place the sky is seen from, per the writer's preference.

### `skyAt` <sub>function</sub>

```ts
function skyAt(now: Date, place: SkyPlace = skyPlace()): RealSky
```

The sky's whole state over a place at a moment (pure; the clock below keeps the store current).

### `useSkyStore` <sub>const</sub>

```ts
const useSkyStore
```

The sky's current state. The clock and the stats feature write it; the moon, moonlight and Moonfield read it.

### `startSkyClock` <sub>function</sub>

```ts
function startSkyClock(): () => void
```

Keep the moon's phase, arc and the day's light current (once a minute: the
moon crosses the sky in about 12 hours, so that's a few pixels at a time,
and the renderers ease between).
- **Returns:** a function that stops it.

---

## src/ui/switch/Switch.tsx

[Source](../src/ui/switch/Switch.tsx)

### `Switch` <sub>component</sub>

```ts
function Switch({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void })
```

A themed on/off switch with its label (no native checkbox).

---

## src/ui/textEditMenu.ts

[Source](../src/ui/textEditMenu.ts)

### `hasTextSelection` <sub>function</sub>

```ts
function hasTextSelection(target: Element | null): boolean
```

Does the field (or the page, for non-inputs) have selected text?

### `isEditable` <sub>function</sub>

```ts
function isEditable(target: Element | null): boolean
```

Is `target` a text field the user can type in (input, textarea, contenteditable)?

### `textEditEntries` <sub>function</sub>

```ts
function textEditEntries(target: Element | null): MenuEntry[]
```

Cut / Copy / Paste / Select all entries for a text field. Cut and Paste
are omitted for read-only targets; Cut and Copy are disabled with no selection.

---

## src/ui/theme/customSkins.ts

[Source](../src/ui/theme/customSkins.ts)

The writer's own skins: a built-in skin to start from plus the tokens and
fonts they changed. Saved in preferences (per machine), shared as small
`.inkwell-skin.json` files, and made into a full skin by `resolveSkin`.

### `CustomSkin` <sub>interface</sub>

```ts
interface CustomSkin {
  /** `custom-…`, never a built-in skin's id. */
  id: string
  name: string
  /** The built-in skin it's made from: its shapes, background and canvas come along. */
  base: string
  /** The tokens changed from the base skin. */
  tokens: Partial<ThemeTokens>
  /** The fonts changed from the base skin's defaults. */
  fonts: Partial<Record<FontRole, string>>
}
```

A skin the writer made.

### `TOKEN_NAMES` <sub>const</sub>

```ts
const TOKEN_NAMES = Object.keys(THEMES[0].tokens) as TokenName[]
```

Every token name, for checking saved and imported skins.

### `newSkinId` <sub>function</sub>

```ts
const newSkinId = () => …
```

A fresh id for a new skin.

### `safeTokenValue` <sub>function</sub>

```ts
function safeTokenValue(value: unknown): value is string
```

Whether a token value is safe to apply: short, one line, and never fetches
anything (no `url()`, `image()`, `@import`), so a shared skin can't reach
the network or break out of its property.

### `readCustomSkin` <sub>function</sub>

```ts
function readCustomSkin(v: unknown): CustomSkin | null
```

A custom skin read from preferences or a file, keeping only what's valid:
known tokens with safe values, fonts that exist, a built-in base.
- **Returns:** null when it isn't a skin at all.

### `readCustomSkins` <sub>function</sub>

```ts
function readCustomSkins(v: unknown): CustomSkin[]
```

The saved custom skins, skipping anything malformed or repeated.

### `resolveSkin` <sub>function</sub>

```ts
function resolveSkin(skin: CustomSkin): ThemeDefinition
```

A custom skin as a full skin: the base with the changes on top.

### `findSkin` <sub>function</sub>

```ts
function findSkin(id: string, custom: readonly CustomSkin[]): ThemeDefinition
```

A skin by id among the built-in and custom ones, falling back to the default.

### `skinToFile` <sub>function</sub>

```ts
function skinToFile(skin: CustomSkin): string
```

A skin as the text of a `.inkwell-skin.json` file.

### `skinFromFile` <sub>function</sub>

```ts
function skinFromFile(text: string): CustomSkin
```

Read a shared skin file as a new skin (with a new id).
@throws when the text isn't an Inkwell skin.

---

## src/ui/theme/readability.ts

[Source](../src/ui/theme/readability.ts)

How readable a skin's text is: the WCAG contrast of its text, muted text
and accent on its panels and pages (the glass over the background). The
skin editor shows these as you change colors; contrast.test.ts holds the
built-in skins to the same minimums.

### `ReadabilityCheck` <sub>interface</sub>

```ts
interface ReadabilityCheck {
  id: 'text-panel' | 'text-page' | 'muted-panel' | 'accent-panel' | 'button-text'
  /** What is checked, in a few words. */
  label: string
  /** The contrast ratio, or null when a color can't be read (a gradient, say). */
  ratio: number | null
  /** The least that reads well (WCAG AA). */
  min: number
  ok: boolean
}
```

One readability check.

### `readability` <sub>function</sub>

```ts
function readability(t: Pick<ThemeTokens, 'bg' | 'glass-panel' | 'glass-page' | 'text' | 'text-muted' | 'accent' | 'accent-contrast'>): ReadabilityCheck[]
```

The checks for a set of tokens. Colors with alpha are painted over what
they sit on, as the screen does.

---

## src/ui/theme/themeStore.ts

[Source](../src/ui/theme/themeStore.ts)

### `useThemeStore` <sub>const</sub>

```ts
const useThemeStore
```

The active skin. The choice itself lives in preferences (prefsStore); this
store keeps the resolved definition and applies tokens and fonts.

---

## src/ui/theme/themes.ts

[Source](../src/ui/theme/themes.ts)

Skins. A skin is a set of design tokens plus a few switches (background
shader, chrome shape, default fonts). Components never hard-code colors,
shadows or fonts, so a new skin is a new entry here; skin-specific shapes
(chamfers, rails) live in a CSS file scoped by `[data-skin="<id>"]` that
still uses only tokens.

Token names map 1:1 to CSS custom properties (`bg` -> `--bg`). theme.css
holds the default skin's values so the first paint is never unstyled.

### `ThemeTokens` <sub>type</sub>

```ts
type ThemeTokens = Record<TokenName, string>
```

A complete set of token values.

### `TokenName` <sub>type</sub>

```ts
type TokenName = …
```

Every design token a skin must define. Adding a token here makes every
skin fail to type-check until it supplies a value.

### `SkinBackground` <sub>interface</sub>

```ts
interface SkinBackground {
  /**
   * `hexfield`: the hex lattice (ported from Notepad Omega's HexShield).
   * `moonfield`: Selene's sky (stars, the moon at the day's phase).
   * `tracefield`: Hardlight's circuit traces, brightest in the gutters.
   * `inkfield`: Ink & Void's diffusing ink with an oil-slick sheen.
   * `orrery`: Astrolabe's engraved brass rings around the workspace.
   * `sunfield`: Solaris's sun, at the day's real place, with an eclipse while Lunaris thinks.
   * `rainfield`: Neon Rain's city lights out of focus behind falling rain.
   * `windowrain`, `streetrain`: the gentle rains on trial: rain on a window,
   * a street at dusk.
   */
  kind: 'hexfield' | 'moonfield' | 'tracefield' | 'inkfield' | 'orrery' | 'sunfield' | 'rainfield' | 'windowrain' | 'streetrain'
}
```

A skin's animated background.

### `CanvasPattern` <sub>interface</sub>

```ts
interface CanvasPattern {
  variant: 'dots' | 'lines' | 'cross' | 'none'
  /** Spacing between dots or grid lines, px at 100% zoom. */
  gap: number
  /** Dot radius or cross size, px. */
  size?: number
  /** Line thickness for `lines` and `cross`, px. */
  lineWidth?: number
  /** This layer's strength, 0..1 (default 1), on top of the `canvas-pattern` color. */
  opacity?: number
}
```

The canvas board's background: React Flow's built-in patterns. Colored by the `canvas-pattern` token.

### `ThemeDefinition` <sub>interface</sub>

```ts
interface ThemeDefinition {
  id: string
  name: string
  /** One line for the skin picker. */
  tagline: string
  /** Drives `color-scheme` and React Flow's color mode. */
  scheme: 'dark' | 'light'
  tokens: ThemeTokens
  /** Default font per role (font ids from fonts.ts). The writer can override each. */
  fonts: Record<FontRole, string>
  /** Animated background behind the panels; absent for flat skins. */
  background?: SkinBackground
  /** The canvas board's pattern; several layers are drawn on top of each other (e.g. a grid plus dust). */
  canvasPattern: CanvasPattern | CanvasPattern[]
  /**
   * How relationships between codex entries are drawn on the canvas:
   * `curve` (default) or `constellation` (lines glow like a star chart's). Both curve.
   */
  relationshipStyle?: 'curve' | 'constellation'
  /**
   * For the writer's own skins: the built-in skin it's made from. Its skin
   * CSS (`[data-skin="<id>"]`: shapes, rails) applies to this one too.
   */
  extends?: string
}
```

A skin: id, display name, light/dark scheme, tokens and switches.

### `THEMES` <sub>const</sub>

```ts
const THEMES: ThemeDefinition[]
```

Built-in skins. The first is the default.

### `DEFAULT_THEME_ID` <sub>const</sub>

```ts
const DEFAULT_THEME_ID = THEMES[0].id
```

Skin used on first launch.

### `findTheme` <sub>function</sub>

```ts
function findTheme(id: string): ThemeDefinition
```

Look up a skin by id, falling back to the default.

### `applyTheme` <sub>function</sub>

```ts
function applyTheme(theme: ThemeDefinition, root: HTMLElement = document.documentElement)
```

Write a skin's tokens onto an element (normally <html>), and mark it with
`data-skin` (the built-in skin it is or is made from) so skin-specific CSS
(shapes, rails) can be scoped to it.
Fonts are applied separately (fonts.ts), since the writer can override them.

---

## src/ui/tooltip/TooltipLayer.tsx

[Source](../src/ui/tooltip/TooltipLayer.tsx)

### `TooltipLayer` <sub>component</sub>

```ts
function TooltipLayer()
```

Renders the single active tooltip. Mounted once by UiLayers.

