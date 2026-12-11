const creativeBoard = document.getElementById('creative-board'); 
const ctx = creativeBoard.getContext("2d");
const postNoteButton = document.getElementById('postNote');

function createPostItNote() {
    ctx.fillStyle = "yellow";
    ctx.fillRect(50, 50, 200, 200);
    ctx.fillStyle = "black";
    ctx.font = "20px Arial";
    ctx.fillText("Post-it Note", 70, 100);
}

postNoteButton.addEventListener('click', createPostItNote);